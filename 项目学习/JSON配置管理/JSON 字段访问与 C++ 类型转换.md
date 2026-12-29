# **如何从 JSON 对象中获取数据？**

当前配置文件的内容为：

```
{
    "roi": {
        "x": 100,
        "y": 100,
        "width": 200,
        "height": 150
    },
    "threshold": 120.0
}
```

经过：

```
const json root = json::parse(file);
```

我们已经获得了内存中的 JSON 对象。

但是当前视觉检测模块需要的是：

```
struct DetectionConfig {
    RoiConfig roi;
    double threshold{};
};
```

因此，需要逐个提取 JSON 字段，并转换为对应的 C++ 数据类型。

这需要使用两个核心函数：

- `at()`：定位数据。
    
- `get<T>()`：转换数据类型。
# **at()：访问指定字段**

## **基本用法**

```
root.at("threshold");
```

`at()` 根据传入的键名，在当前 JSON 对象中查找对应的值。
![[Pasted image 20261229171802.png]]
注意一个关键点：

**at() 返回的不是 C++ 的 double、int 或 string，而是对指定 JSON 值的引用。**

由于当前 `root` 被声明为 `const`，因此这里返回的是 const 引用。

可以写成：

```
const json& threshold_node = root.at("threshold");
```

这表示 `threshold_node` 引用了 `root` 内部保存的 `threshold` 数据，并没有复制该 JSON 值。
## **如何访问嵌套对象？**

如果我们需要访问 `roi` 中的 `x`：

```
root.at("roi").at("x");
```

过程如下：
![[Pasted image 20261229171930.png]]
这就是连续调用成员函数。

上一个 `at()` 返回的 JSON 值，又能够继续调用下一个 `at()`。
## **如果字段不存在怎么办？**

例如：

```
root.at("camera");
```

当前配置没有 `camera` 字段。

这时，`at()` 会抛出 `json::out_of_range` 异常。

如果对一个不属于 JSON Object 的值使用字符串键进行 `at()` 访问，则会抛出类型错误异常。

这种行为很适合我们的配置读取功能，因为必需字段缺失时，不应该默认继续运行。
# **为什么推荐 at()，而不是 operator[]？**

nlohmann/json 也支持下标运算符：

```
root["roi"]["x"];
```

那么为什么当前项目更推荐：

```
root.at("roi").at("x");
```

区别主要体现在访问不存在的字段时。

假设有一个非 const JSON 对象：

```
json root = json::parse(file);
```

现在使用：

```
root["camera"];
```

因为 `camera` 不存在，这个操作会插入一个新字段，其值为 `null`，从而改变原来的 JSON 对象。

而：

```
root.at("camera");
```

不会插入字段，而是直接报告异常。

对于 `const json` 对象，使用 `operator[]` 访问不存在的键属于未定义行为，调试模式下通常触发断言。

|操作|字段存在|字段不存在|
|---|---|---|
|非 const `json` 的 `[]`|返回对应值的引用|插入值为 null 的字段|
|const `json` 的 `[]`|返回 const 引用|未定义行为|
|`at()`|返回对应值的引用|抛出异常|

因此：

- 读取必须存在的配置字段：推荐 `at()`。
    
- 构造或修改 JSON 对象：可以使用 `[]`。
    

以后需要生成检测记录 JSON 或网络通信消息时，`[]` 就可能非常方便。
# **get<踢>()：将 JSON 数据转换成 C++ 类型**

## **基本用法**

```
double threshold =
    root.at("threshold").get<double>();
```

分成两步理解：

```
const json& node = root.at("threshold");

double threshold = node.get<double>();
```

第一行找到对应的数据。

第二行将 JSON 数据转换为真正的 C++ `double` 类型。

第一行找到对应的数据。

第二行将 JSON 数据转换为真正的 C++ `double` 类型。
![[Pasted image 20261229172343.png]]
转换之后，我们就可以直接使用它进行数值计算：

```
const bool is_ok = mean_value >= threshold;
```

## **为什么 get 后面有一个类型参数？**

```
get<int>()
get<double>()
get<std::string>()
```

这就是你之前学过的**成员函数模板**。

从使用者的角度，可以将其简化理解为类似下面的接口：

```
class JsonValue {
public:
    template <typename T>
    T get() const;
};
```

这只是用于理解模板语法的简化示意，并非 nlohmann/json 的真实源码。

调用时：

```
node.get<int>();
```

显式指定了模板类型参数 `T` 为 `int`。

编译器据此选择并实例化所需的模板实现。

这里需要注意，`int` 并不是普通的函数参数，而是**模板参数**。

|表达式|指定的目标类型|
|---|---|
|`get<int>()`|int|
|`get<double>()`|double|
|`get<std::string>()`|std::string|
|`get<bool>()`|bool|
# **get<踢>() 并不等于严格的类型校验**

这是本阶段最重要的工程注意事项。

假设 JSON 文件中为：

```
{
    "roi": {
        "x": 100.9
    }
}
```

如果直接执行：

```
int x = root.at("roi").at("x").get<int>();
```

得到的结果可以是：

```
100
```

并不一定会因为 JSON 中保存的是小数而抛出异常。

这是因为 nlohmann/json 允许数值类型之间的转换，其行为遵循相应的 C++ 数值转换规则。该库也不会自动检查源数值是否能够被目标数值类型表示。

对我们的质检项目而言，ROI 坐标必须是整数。

如果用户错误地配置了100.9，我们应该明确报告配置错误，而不是悄悄将它转换成100。

所以后续必须遵循：

**先检查 JSON 字段类型及数值范围，再调用 get<踢>() 转换。**

这部分就是下一阶段1.3.5.3需要学习的内容。
# **结合真实项目：填充 DetectionConfig**

现在我们已经具备提取全部检测参数的基础能力。

最直观的实现方式是：

```
DetectionConfig config{};

config.roi.x =
    root.at("roi").at("x").get<int>();

config.roi.y =
    root.at("roi").at("y").get<int>();

config.roi.width =
    root.at("roi").at("width").get<int>();

config.roi.height =
    root.at("roi").at("height").get<int>();

config.threshold =
    root.at("threshold").get<double>();
```

这段代码还可以进一步改善。
## **避免重复查找 ROI 对象**

观察发现，每次读取 ROI 参数都要调用：

```
root.at("roi")
```

我们可以提前获得 ROI 子对象的引用：

```
const json& roi_node = root.at("roi");
```

然后进行访问：

```
DetectionConfig config{};

config.roi.x = roi_node.at("x").get<int>();
config.roi.y = roi_node.at("y").get<int>();
config.roi.width = roi_node.at("width").get<int>();
config.roi.height = roi_node.at("height").get<int>();

config.threshold = root.at("threshold").get<double>();
```
### **为什么使用 const json&？**

```
const json& roi_node = root.at("roi");
```

这里使用引用是因为：

- ROI 子对象已经存在于 `root` 中。
    
- 不需要再创建一个独立的 JSON 对象副本。
    
- 当前只需要读取数据，不需要修改。
    
- `root` 在读取过程中始终有效，因此引用可以安全使用。

这和上一阶段讨论的返回局部对象引用并不矛盾。

| 场景                                   | 是否安全 |
| ------------------------------------ | ---- |
| 在 `root` 的有效生命周期内引用其子对象              | 安全   |
| 返回一个已经销毁的局部 JSON 对象的引用               | 不安全  |
| 将 JSON 中的数值提取到独立的 DetectionConfig 对象 | 安全   |

提取完成后，即使 `root` 被销毁，`config` 中保存的整数和浮点数仍然有效，因为这些数值已经存储在 `config` 自己的成员中。

**第1题**

`root.at("threshold")` 和 `root.at("threshold").get<double>()` 的返回结果有什么区别？

**第2题**

为什么对于必需的配置字段，我们推荐使用 `at()`，而不是 `operator[]`？

**第3题**

```
root.at("roi").at("x").get<int>();
```

请按照执行顺序解释这三个函数调用分别做了什么。

**第4题**

执行下面的代码：

```
const json& roi_node = root.at("roi");
```

是否创建了一个独立的 JSON 对象副本？为什么这个引用在当前函数中可以安全使用？

**第5题**

如果 JSON 中的 ROI 坐标为100.9，直接调用 `get<int>()` 是否一定会报告类型错误？为什么需要在调用 `get<int>()` 之前先检查字段类型？

**第6题**

```
config.roi.x = roi_node.at("x").get<int>();
```

执行完成后，如果 `root` 对象被销毁，`config.roi.x` 是否还能正常使用？为什么？

1.第一个返回的是JSON对象 第二个将JSON对象转化为double类型返回
2.因为对于必需的字段,at如果没找到会抛出异常 而对于operator[]没找到会插入值为null的字段,如果是const的json还会产生未定义行为
3.找到at子json再找x,然后转化为int型
4.没有 因为在root的生命周期当中
5.不会 因为他会和c++一样进行类型转换 不报错
6.能正常使用 因为已经做了拷贝,不依赖于root的生命周期

at 函数负责根据键名定位 JSON 中的数据，并返回对应 JSON 值的引用。get 函数负责类型转换，将 JSON 数据转换成程序需要的 C++ 数据类型。前者解决数据访问问题，后者解决数据转换问题。

对于必须存在的配置字段，我会使用 at 进行访问，因为字段不存在时它会抛出异常。非 const JSON 对象使用下标运算符访问不存在的字段时，可能自动插入一个 null 值，而 const JSON 对象这样访问则属于未定义行为。因此，at 更适合严格的配置文件读取。

首先通过 at 获取根对象中 roi 子对象的引用，然后在这个子对象中继续通过 at 找到 x 字段，最后通过 get 将对应的 JSON 数值转换成 C++ 的 int 类型。

因为这里使用的是 const 引用，所以不会创建独立的 JSON 对象副本，只是引用 root 内部已有的 ROI 子对象。当前函数执行期间 root 始终有效，而且没有修改其内部数据，因此这个引用可以安全使用。

get 函数允许 JSON 数值类型之间进行转换，并不一定会严格检查源数据是否满足业务要求。例如将100.9转换成 int 时，小数部分可能被直接截断。因此对于 ROI 坐标这种要求整数的字段，我会先检查其原始类型和数值范围，再进行类型转换，避免错误配置被静默接受。

可以正常使用。因为 get 完成类型转换之后，数值已经通过值语义保存到 DetectionConfig 的成员中，而不是引用原来的 JSON 数据。因此配置对象的生命周期与 JSON 对象的生命周期是独立的。
