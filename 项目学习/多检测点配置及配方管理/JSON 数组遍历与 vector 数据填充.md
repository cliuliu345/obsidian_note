## **从单个检测点到多个检测点**

之前读取配置时：

```
const json& roi_node = root.at("roi");
```

可以直接获取唯一的 ROI 配置。

但是升级后的配方为：

```
{
    "productCode": "LABEL_DEMO",
    "recipeVersion": "v1.0",
    "checkpoints": [
        {
            "name": "label_presence",
            "ruleType": "mean_gray",
            "roi": {
                "x": 100,
                "y": 100,
                "width": 200,
                "height": 150
            },
            "threshold": 120.0
        },
        {
            "name": "mark_presence",
            "ruleType": "mean_gray",
            "roi": {
                "x": 320,
                "y": 100,
                "width": 100,
                "height": 150
            },
            "threshold": 150.0
        }
    ]
}
```

此时必须先获取整个检测点数组，再逐个读取里面的检测点。
## **获取并检查 JSON 数组**

```
const json& checkpoints_node =
    root.at("checkpoints");
```

这里的 `checkpoints_node` 引用了整个 JSON 数组。

接下来检查：

```
if (!checkpoints_node.is_array()) {
    throw std::runtime_error(
        "Checkpoints must be an array."
    );
}
```
### **is_array() 的含义**

`is_array()` 是 JSON 对象的成员函数，用于判断当前 JSON 值是否属于数组类型，返回 `bool`。

|JSON 内容|`is_array()`|
|---|---|
|`[1, 2, 3]`|true|
|`[]`|true|
|`{"x": 100}`|false|
|`"hello"`|false|
|`100`|false|
### **为什么还需要判断数组是否为空？**

```
if (checkpoints_node.empty()) {
    throw std::runtime_error(
        "Recipe contains no checkpoints."
    );
}
```

下面的配置在 JSON 语法和数组类型上都是正确的：

```
{
    "productCode": "LABEL_DEMO",
    "recipeVersion": "v1.0",
    "checkpoints": []
}
```

但是，这意味着没有设置任何检测点。

如果程序仍然执行检测，而且总结果默认初始化为 `true`，就可能出现所有产品都被错误判定为 OK 的情况。

因此，空检测点数组必须被拒绝。
# **如何遍历 JSON 数组？**

原始文档 §5.3 的配方解析代码中采用了范围 for 循环。

我们也使用相同的方式：

```
for (const auto& item : checkpoints_node) {
    // 读取当前检测点
}
```
## **代码执行原理**
![[Pasted image 20261230164318.png]]不需要事先知道数组中有多少个元素。
## **为什么使用 const auto&？**

对于当前代码：

```
for (const auto& item : checkpoints_node)
```

三个关键字分别承担以下作用：

|语法|作用|
|---|---|
|`auto`|由编译器推导变量类型|
|`&`|引用当前 JSON 数组元素，避免复制|
|`const`|不允许通过该引用修改原始 JSON 元素|

如果写成：

```
for (auto item : checkpoints_node)
```

每次循环都会创建一个 JSON 元素的副本。

而我们只是读取配置，所以没有必要进行复制。

这正好复习了之前学习的值传递与引用传递。
# **每次循环如何创建一个检测点？**

在循环内部：

```
for (const auto& item : checkpoints_node) {

    CheckpointConfig checkpoint{};

    checkpoint.name =
        item.at("name").get<std::string>();

    checkpoint.rule_type =
        item.at("ruleType").get<std::string>();

    // 继续读取 ROI 和 threshold
}
```

注意这里：

```
CheckpointConfig checkpoint{};
```

定义在循环内部。

因此，每次循环都会创建一个新的检测点对象，用于保存当前检测点的数据。

而不是将所有检测点的数据不断覆盖到同一个业务对象中。

ROI 参数的解析可以直接复用我们之前已经完成的 `readRoiInt()`：

```
const json& roi_node = item.at("roi");

checkpoint.roi.x = readRoiInt(roi_node, "x");
checkpoint.roi.y = readRoiInt(roi_node, "y");

checkpoint.roi.width =
    readRoiInt(roi_node, "width");

checkpoint.roi.height =
    readRoiInt(roi_node, "height");
```

阈值读取方式仍然是：

```
checkpoint.threshold =
    item.at("threshold").get<double>();
```

这里为了说明数据提取过程，暂时省略了必要的类型和范围检查，完整实现中必须保留。

之前开发的配置读取和整数校验逻辑仍然有价值，不需要重新开发一份相同的代码。
# **将检测点添加到 vector**

读取并校验一个检测点之后，需要将它保存到整体配方中。

```
recipe.checkpoints.push_back(checkpoint);
```

这里会使用拷贝构造，将 `checkpoint` 中的数据复制到 `vector` 管理的新元素中。

也可以使用：

```
recipe.checkpoints.push_back(
    std::move(checkpoint)
);
```

这将使 `vector` 使用移动构造来初始化新元素。
![[Pasted image 20261230164838.png]]
当前 `CheckpointConfig` 中存在两个字符串成员：

```
std::string name;
std::string rule_type;
```

未来还会包含用于规则私有参数的 `std::map`。

所以在当前临时检测点校验完成、后续不再使用其原有数据的情况下，可以使用 `std::move()`。
## **为什么这里推荐 std::move()，之前 return 却不推荐？**

这是你之前学习过的知识，现在正好进行对比。

| 使用场景                   | 推荐写法                                | 原因           |
| ---------------------- | ----------------------------------- | ------------ |
| 返回局部配置对象               | `return config;`                    | 保留 NRVO 优化机会 |
| 将不再使用的局部对象放入 vector    | `push_back(std::move(checkpoint));` | 使其能够选择移动构造   |
| 将仍然需要保留原数据的对象放入 vector | `push_back(checkpoint);`            | 保留原对象的值      |

这里的 `checkpoint` 虽然是局部变量，但它是一个有名字的左值。

所以直接调用 `push_back(checkpoint)` 会选择接受左值的重载。使用 `std::move()` 才能将其转换为将亡值，使其选择相应的移动构造路径。

**std::move() 是否应该使用，取决于具体操作的语义，而不是看到局部变量就使用。**
# **配方解析的核心循环**

将刚才的内容组合起来：

```
RecipeConfig recipe{};

const json& checkpoints_node =
    root.at("checkpoints");

if (!checkpoints_node.is_array() ||
    checkpoints_node.empty()) {

    throw std::runtime_error(
        "Checkpoints must be a non-empty array."
    );
}

for (const auto& item : checkpoints_node) {

    // 读取并校验单个检测点
    CheckpointConfig checkpoint =
        parseCheckpoint(item);

    // 保存到检测点集合
    recipe.checkpoints.push_back(
        std::move(checkpoint)
    );
}

return recipe;
```

其中 `parseCheckpoint()` 是我们后续建议实现的辅助函数。

它负责处理单个检测点的全部字段读取与局部校验。

`loadRecipeFromFile()` 则负责整个配方的读取及整体校验。

这样可以避免将所有逻辑都堆积在一个函数中。

**第1题**

为什么必须同时检查：

```
checkpoints_node.is_array()
```

和：

```
checkpoints_node.empty()
```

**第2题**

```
for (const auto& item : checkpoints_node)
```

这里的 `item` 是整个 JSON 数组，还是数组中的一个元素？为什么使用 `const auto&`？

**第3题**

为什么要将 `CheckpointConfig checkpoint{}` 或对应的对象初始化操作放在循环内部？

**第4题**

下面两种写法分别会采用什么方式将对象添加到 `vector` 中？

```
recipe.checkpoints.push_back(checkpoint);
```

```
recipe.checkpoints.push_back(
    std::move(checkpoint)
);
```

**第5题**

为什么在这里可以使用 `std::move(checkpoint)`，而之前的 `return config;` 不推荐主动添加 `std::move()`？

我的回答:
1.第一个是因为现在就是需要他是数组 第二个是因为如果检查点集合为空不符合业务需求 2.数组中的一个元素 为了不拷贝 不修改 3.因为加入数组之后,肯定要重新初始化重新读取 4.拷贝构造 移动构造 5.因为那样子可能会错过优化 而这里加入容器后我们不需要这个对象了 移动构造即可

is_array 用于检查 checkpoints 是否符合配方要求的数组结构，而 empty 用于判断是否实际配置了检测点。即使一个空数组符合 JSON 语法规范，也无法完成有效的产品检测，因此必须拒绝空检测点集合。

每次循环中的 item 都是 JSON 数组中的一个元素。使用 auto 可以让编译器自动推导类型，使用引用避免复制 JSON 对象，使用 const 保证读取配置时不会通过该引用修改原始数据。

每个检测点都应该从一个新初始化的对象开始，尤其可以避免上一个检测点的可选参数残留到下一个检测点中。

直接传入具名对象时，它属于左值，因此会调用接受左值的 push_back 重载，通过拷贝构造创建容器元素。而 std::move 将它转换成将亡值，使容器可以通过移动构造创建元素，减少字符串等成员资源的复制。

直接返回局部对象时，编译器有机会进行 NRVO，主动使用 std::move 反而可能妨碍返回值优化。而将一个后续不再使用的临时检测点加入 vector 时，没有这种 NRVO 场景，我可以通过 std::move 让容器采用移动构造，减少不必要的资源复制。
