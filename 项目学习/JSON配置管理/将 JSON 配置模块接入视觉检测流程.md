# **设计配置文件路径的传递方式**

配置加载函数需要文件路径：

```
DetectionConfig loadDetectionConfig(
    const std::string& config_path
);
```

那么 `main()` 应该如何获得这个路径？
## **方案一：固定配置文件路径**

```
const std::string config_path =
    "config/detection.json";
```

优点是简单，缺点是无法灵活指定其他配置文件。
## **方案二：通过命令行传入配置文件路径**

```
./vision_cli detect product.jpg config/detection.json
```

这样可以方便地对不同产品使用不同配置。
## **推荐方案：兼容两种方式**

建议将命令行接口设计为：

```
vision_cli detect <image_path> [config_path]
```

其中：

- `<image_path>`：必须提供。
    
- `[config_path]`：可选参数。
    
- 未提供配置路径时，使用 `config/detection.json`。
    
- 提供配置路径时，使用指定的配置文件。
    

在项目根目录执行，可以使用原有命令：

```
./build-host/vision_cli detect samples/ok/product.jpg
```

也可以显式指定配置文件：

```
./build-host/vision_cli detect \
    samples/ok/product.jpg \
    config/detection.json
```

以上图片文件名仅为示例。

这种设计能够保持原有命令行接口的兼容性，同时增加配置路径的灵活性。

**这是我提出的接口设计建议，并非已经确认的原始文档接口规定。**

需要注意，相对路径是相对于程序运行时的当前工作目录，而不是可执行文件所在的目录。

如果在 `build-host` 中运行，应显式提供正确的相对路径：

```
./vision_cli detect \
    ../samples/ok/product.jpg \
    ../config/detection.json
```
# **实际代码修改**

**修改文件：**`src/main/main.cpp`

本次主要修改四个位置。

## **第一处：修改命令行参数检查**

原来的判断：

```
if (argc != 3 ||
    std::string(argv[1]) != "detect") {
    return 1;
}
```

修改为：

```
if ((argc != 3 && argc != 4) ||
    std::string(argv[1]) != "detect") {

    std::cerr
        << "Usage: vision_cli detect "
        << "<image_path> [config_path]"
        << std::endl;

    return 1;
}
```

为什么允许 `argc` 等于3或4？

|下标|不指定配置文件|指定配置文件|
|---|---|---|
|`argv[0]`|vision_cli|vision_cli|
|`argv[1]`|detect|detect|
|`argv[2]`|图像路径|图像路径|
|`argv[3]`|不存在|配置路径|
|`argc`|3|4|

之前学习过的短路求值机制在这里仍然适用。
## **第二处：获取配置文件路径**

```
const std::string image_path = argv[2];

const std::string config_path =
    argc == 4
        ? argv[3]
        : "config/detection.json";
```

三目运算符根据用户是否提供额外参数，决定采用哪一个配置文件路径。
## **第三处：调用配置模块**

确保包含：

```
#include "config/detection_config.hpp"
#include <exception>
```

然后加载配置：

```
try {
    const DetectionConfig config =
        loadDetectionConfig(config_path);

    // 已有视觉检测流程
}
catch (const std::exception& e) {
    std::cerr << "Error: "
              << e.what()
              << std::endl;

    return 1;
}
```

这里建议将配置加载和后续检测流程放在 `try` 代码块中。

这样除了能够捕获配置加载异常，还能在程序入口边界处理检测过程中传播出来的标准异常。

如果配置加载失败，程序不会继续执行后续检测。
## **第四处：替换硬编码参数**

删除原来的固定数值：

```
const int roi_x = 100;
const int roi_y = 100;
const int roi_width = 200;
const int roi_height = 150;
const double threshold = 120.0;
```

替换为：

```
const int roi_x = config.roi.x;
const int roi_y = config.roi.y;
const int roi_width = config.roi.width;
const int roi_height = config.roi.height;

const double threshold = config.threshold;
```

后续已经实现并验收的算法不需要改变：

```
const bool is_ok = mean_value >= threshold;
```

为什么这里暂时保留这些局部变量，而不是将所有使用位置全部改成 `config.roi.x` 等表达式？

因为当前阶段只需要改变数据来源。采用最小范围增量修改，可以降低破坏已有功能的风险。

后续进行检测模块重构时，再统一优化参数传递方式。
# **集成后的完整数据流**
![[Pasted image 20261230152916.png|578]]上图展示的是数据依赖关系。实际代码可以先加载配置，再读取图像，任何一步失败都应阻止后续检测。
# **如何证明配置文件真正生效？**

仅仅打印出 JSON 文件中的参数还不够。

我们需要证明：**改变配置参数，能够改变检测算法的实际运行结果。**
## **验证阈值配置生效**

假设某张测试图像的 ROI 灰度均值为150。
![[Pasted image 20261230153051.png]]
## **验证 ROI 配置生效**

可以使用一张左边较暗、右边较亮的测试图像，分别配置两个不同的 ROI。
![[Pasted image 20261230153101.png]]















