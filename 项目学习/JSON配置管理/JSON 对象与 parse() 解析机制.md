## **nlohmann::json 究竟是什么？**

以前学习 OpenCV 时，我们使用：

```
cv::Mat image;
```

其中 `cv::Mat` 是 OpenCV 提供的图像数据管理类型。

类似地，nlohmann/json 提供了一个用于表示和管理 JSON 数据的类型：

```
nlohmann::json
```

例如：

```
nlohmann::json root;
```

这里：

- `nlohmann` 是命名空间。
    
- `json` 是库提供的类型名，实际上是一个类模板特化的类型别名。
    
- `root` 是创建出来的 JSON 对象。

你暂时不需要深入研究它的模板实现。

我们只需要理解：**它能够在 C++ 程序中保存 JSON 数据及其层次结构。**+
## **为什么需要这种类型？**

普通 C++ 变量通常具有固定的数据类型。

```
int x = 100;
double threshold = 120.0;
std::string name = "camera";
```

而 JSON 数据可以包含不同类型的值，还可以相互嵌套。

`nlohmann::json` 可以根据实际保存的内容表示数值、字符串、对象、数组等不同的 JSON 值。
![[Pasted image 20261229163643.png]]
# **使用 using 定义类型别名**

如果每次使用 JSON 类型时都写：

```
nlohmann::json
```

代码会比较冗长。

因此，通常可以在 `detection_config.cpp` 中定义：

```
#include <nlohmann/json.hpp>

using json = nlohmann::json;
```

之后就可以直接写：

```
json root;
```

它与下面的代码含义相同：

```
nlohmann::json root;
```

这里复习一下 C++ 的 `using` 类型别名语法：

```
using 新类型名 = 已有类型;
```

它类似于 C 语言中的 `typedef`，并没有创建一个全新的、独立的类型。

注意区分以下两种写法：

|写法|作用|
|---|---|
|`using json = nlohmann::json;`|定义类型别名|
|`using namespace nlohmann;`|将命名空间中的名称引入非限定名称查找|

当前推荐第一种方式，更明确，也可以减少不必要的名称冲突。
# **json::parse() 的使用方法**

假设我们的配置文件内容为：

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
## **首先打开文件**

```
std::ifstream file(config_path);

if (!file) {
    throw std::runtime_error(
        "Failed to open config file: " + config_path
    );
}
```

这里与之前 `main()` 中的错误处理有所区别。

以前我们直接使用：

```
return 1;
```

但是当前函数的返回类型是 `DetectionConfig`，它应该返回一个有效的配置对象，而不是一个程序退出码。

因此，当前设计建议是：当函数无法提供有效的配置结果时，通过异常向调用方报告失败。

异常处理的完整设计将在1.3.5.4中讲解。
## **使用 parse() 解析文件**

```
const json root = json::parse(file);
```

这是本次最重要的一行代码。
![[Pasted image 20261229164058.png]]
### **参数与返回值**

|项目|含义|
|---|---|
|`json::parse()`|JSON 类型的静态成员函数|
|`file`|正在读取的文件输入流|
|返回值|解析得到的 JSON 对象|
|`root`|保存解析结果的变量|
|`const`|当前阶段不需要修改解析得到的数据|

注意：我们没有先使用 `std::getline()` 或其他接口将整个文件内容读入 `std::string`。

因为 `parse()` 本身就支持从输入流读取数据，所以没有必要额外编写这部分代码。
# **为什么 parse() 可以直接通过类名调用？**

这是一个结合真实项目复习 C++ 静态成员函数的机会。

```
json::parse(file);
```

这里并不是普通对象的成员函数调用。

因为 `parse()` 是静态成员函数，它不需要依赖某个已经存在的 JSON 对象。

对比：

```
cv::Mat image;

image.empty();
```

和：

```
json::parse(file);
```

|表达式|调用形式|是否需要已有对象|
|---|---|---|
|`image.empty()`|普通成员函数|需要|
|`json::parse(file)`|静态成员函数|不需要|

从第一性原理理解：

- `empty()` 需要检查某一个具体 `Mat` 对象的状态。
    
- `parse()` 的职责是根据外部输入创建并返回解析结果，因此不需要提前准备一个 JSON 对象。
    

这也是为什么我们可以直接写：

```
const json root = json::parse(file);
```

而不需要先创建 `root` 再进行解析。
# **JSON 解析成功和失败时会发生什么？**

## **情况一：合法的 JSON**

```
{
    "threshold": 120.0
}
```

执行：

```
const json root = json::parse(file);
```

解析成功，`root` 对象中保存了对应字段和值。

注意，这份配置虽然缺少 `roi`，但仍然是合法的 JSON。

因此，解析器不会因为缺少 `roi` 就拒绝它。
## **情况二：JSON 语法错误**

```
{
    "threshold": 120.0,
}
```

最后多了一个逗号，不符合标准 JSON 语法。

默认情况下，`json::parse()` 会抛出 `json::parse_error` 异常。
## **情况三：JSON 语法正确，但参数不合理**

```
{
    "threshold": 500
}
```

`parse()` 仍然可以正常完成。

因为 JSON 解析器并不知道我们的视觉检测阈值必须位于0～255之间。
![[Pasted image 20261229164911.png]]
另外，合法 JSON 的根节点也不一定是对象。例如数组 `[100, 200]` 同样能够解析成功，但不符合我们设计的配置结构。

所以后续仍然需要检查根节点及字段类型。
# **当前阶段的真实项目代码片段**

未来在 `src/config/detection_config.cpp` 中，将使用以下头文件：

```
#include "config/detection_config.hpp"

#include <fstream>
#include <stdexcept>
#include <nlohmann/json.hpp>

using json = nlohmann::json;
```

其中：

|头文件|用途|
|---|---|
|`detection_config.hpp`|配置结构体及接口声明|
|`<fstream>`|文件输入流|
|`<stdexcept>`|`std::runtime_error` 异常类型|
|`<nlohmann/json.hpp>`|JSON 数据管理和解析|

在未来的 `loadDetectionConfig()` 函数体中，第一部分代码为：

```
// 打开配置文件
std::ifstream file(config_path);

if (!file) {
    throw std::runtime_error(
        "Failed to open config file: " + config_path
    );
}

// 解析 JSON
const json root = json::parse(file);
```

此时 `root` 只是一个解析完成的 JSON 对象，还没有转换为我们真正需要的 `DetectionConfig`。

下一阶段将解决这个转换问题。

本次暂不创建不完整的函数实现，避免在所有必要参数尚未提取和校验时，返回一个无效的配置对象。

**第1题**

```
using json = nlohmann::json;
```

这行代码是否创建了一个新的类？它有什么作用？

**第2题**

```
const json root = json::parse(file);
```

这里的 `parse()` 属于普通成员函数还是静态成员函数？为什么可以直接通过 `json::` 调用？

**第3题**

执行完上述代码后，`root` 中保存的是原始 JSON 文本，还是解析后的结构化数据？

**第4题**

以下配置是否能够通过 `json::parse()` 解析？能否直接用于我们的质检程序？

```
{
    "threshold": 500
}
```

**第5题**

假设配置文件打开成功，但执行 `json::parse(file)` 时抛出了异常。在正常的异常栈展开过程中，是否需要手动调用 `file.close()`？为什么？

我的回答:
1.没有 这是一个起别名的作用
2.静态成员函数 不依附某个具体对象而存在
3.解析后的结构化数据
4.可以 不能
5.不需要,因为这是一个RAII管理的类

using 在这里用于定义类型别名，并没有创建新的类或者新的数据类型。它只是为已有的 nlohmann::json 类型提供了一个更简洁的名称，方便后续使用。

parse 是 JSON 类提供的静态成员函数，不依赖某个具体的 JSON 对象，也没有 this 指针。它根据传入的数据进行解析，并返回解析结果，因此可以直接通过类名和作用域解析运算符进行调用。

root 中保存的是解析后的结构化数据，而不是原始 JSON 文本。JSON 库已经识别了键值关系、数据类型和嵌套结构，因此程序可以直接通过字段名称访问所需数据。

可以正常解析，因为它符合 JSON 语法规范。但是不能直接用于当前质检算法，因为500超过了8位灰度图像的有效阈值范围，而且配置还缺少必需的 ROI 字段。因此 JSON 解析成功之后仍然需要进行业务参数校验。

不需要。ifstream 是遵循 RAII 思想的资源管理类。如果 JSON 解析过程中抛出异常，在正常的异常栈展开过程中，已经构造完成的局部 ifstream 对象会自动析构并关闭文件，因此不需要额外编写文件关闭逻辑。



