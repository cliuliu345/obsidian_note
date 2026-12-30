# **为什么现在需要多检测点？**

假设一个产品需要检查两个位置：
![[Pasted image 20261230154305.png|468]]
每一个检测点都需要：

- 自己的名称。
    
- 自己的 ROI。
    
- 自己的检测规则。
    
- 自己的检测阈值。

当全部检测点都通过时，产品才判定为 OK。

目前我们的 `DetectionConfig` 只能够保存一个 ROI 和一个阈值，已经无法满足这种需求。
# **什么是配方？**

在工业质检项目中，配方（Recipe）可以理解为：

**针对某一类产品的一整套检测标准和相关业务参数。**

例如：

|产品型号|检测内容|检测标准|
|---|---|---|
|产品 A|标签存在、位置正确|A 对应的 ROI 和阈值|
|产品 B|标签存在、颜色正确|B 对应的 ROI 和阈值|

同一个检测程序可以通过切换配方，执行不同产品的质检任务。

这样就不需要为每种产品重新开发一套软件。
# **升级 JSON 配置结构**

## **当前单点配置**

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
## **多检测点配方**

根据原始文档 §5.3 的 `checkpoints` 设计，以及 §5.4 增加的配方版本字段，我们将格式升级为：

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

其中字段组织方式来源于原始文档，两个检测点的具体位置和阈值为教学示例，不是经过实际样本标定的参数。
## **新增字段的作用**

|字段|作用|
|---|---|
|`productCode`|标识该配方适用的产品型号|
|`recipeVersion`|标识当前检测配方的版本，用于追溯|
|`checkpoints`|保存所有检测点|
|`name`|标识某个具体检测点|
|`ruleType`|指定该检测点使用哪一种检测算法|

注意，`name` 和 `ruleType` 具有不同的含义。

例如，`label_presence` 和 `mark_presence` 是两个不同的检测点，但它们都可以使用同一种 `mean_gray` 检测算法。

也就是说，**一个检测算法可以被多个检测点复用。**
# **JSON 数组的工作原理**

之前学习的 JSON 配置主要使用对象：

```
{
    "x": 100,
    "y": 100
}
```

而现在需要使用数组：

```
[
    {
        "name": "label_presence"
    },
    {
        "name": "mark_presence"
    }
]
```

JSON 数组使用方括号表示，内部元素拥有一定的排列顺序。

可以将它与之前学习过的 `std::vector` 联系起来理解。![[Pasted image 20261230154833.png]]
JSON 中检测点的数量可以变化，对应 C++ 中 `vector` 的元素数量也可以变化。

因此，无论是一个检测点、两个检测点还是更多检测点，都不需要改变检测程序的主体结构。
# **设计对应的 C++ 数据结构**

原始文档采用 `roi_config`、`checkpoint_config`、`recipe_config` 三层结构。

为了延续我们目前工程中的命名风格，建议使用对应的 PascalCase 类型名。功能和职责保持一致。

## **ROI 配置**

这部分可以直接复用已经实现的结构体：

```
struct RoiConfig {
    int x{};
    int y{};
    int width{};
    int height{};
};
```

## **单个检测点配置**

```
struct CheckpointConfig {
    std::string name;
    std::string rule_type;

    RoiConfig roi;
    double threshold{};
};
```

与之前的 `DetectionConfig` 相比，主要增加了：

- 检测点名称。
    
- 检测规则类型。
## **整体配方配置**

```
struct RecipeConfig {
    std::string product_code;
    std::string recipe_version;

    std::vector<CheckpointConfig> checkpoints;
};
```

需要包含：

```
#include <string>
#include <vector>
```
![[Pasted image 20261230160607.png|604]]
后续还会按照原文扩展规则私有 `params`、图片保存策略等字段，但不会提前实现其他检测算法、图片保存或设备联动。
# **什么这个设计非常重要？**

后续小目标2～5需要陆续实现：

- 模板匹配。
    
- 颜色面积检测。
    
- 边缘轮廓检测。
    
- 位置偏移检测。

如果没有提前建立统一的检测点结构，每增加一种算法都可能需要重新修改配置格式、检测流程和结果接口。

我们现在建立的 `CheckpointConfig` 就是这些算法共同使用的业务数据合同。

这也是为什么必须先完成小目标1的规则引擎，再进入其他算法开发。

**第1题：** 工业质检中的配方是什么？为什么不同产品需要不同的配方？

**第2题：** 为什么 `RecipeConfig` 中使用 `std::vector<CheckpointConfig>`，而不是直接保存一个 `CheckpointConfig`？

**第3题：** `name` 和 `ruleType` 有什么区别？多个检测点能否使用相同的 `ruleType`？

**第4题：** 如果某个检测点判定为 NG，而其他检测点都为 OK，那么整个产品应该判定为什么？

**第5题：** 为什么配方需要同时保存产品型号 `productCode` 和配方版本 `recipeVersion`？

1.**针对某一类产品的一整套检测标准和相关业务参数。**
同一个检测程序可以通过切换配方，执行不同产品的质检任务。
这样就不需要为每种产品重新开发一套软件。
2.因为有多个检测点 用一个数组去存
3.name是标识某个具体检测点









