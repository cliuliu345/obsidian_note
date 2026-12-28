# **添加图像处理模块依赖**

## **1. 前置知识**

本步骤不需要学习新的知识，只需要复习：

- `find_package()`：查找第三方库。
    
- `COMPONENTS`：指定需要的库组件。
    
- `target_link_libraries()`：指定构建目标的链接依赖。
    
- `#include`：引入函数、类等声明。

## **为什么需要修改 CMakeLists.txt？**

之前我们的程序只需要读取图像，所以使用了 OpenCV 的两个模块。

现在需要进行灰度转换，需要增加 `imgproc` 模块。

| OpenCV 模块   | 当前项目中的用途                                       |
| ----------- | ---------------------------------------------- |
| `core`      | `cv::Mat`、`cv::Rect`、`cv::Scalar`、`cv::mean()` |
| `imgcodecs` | `cv::imread()`                                 |
| `imgproc`   | `cv::cvtColor()`                               |
## **修改真实项目代码**

**修改文件一：**`CMakeLists.txt`

找到原来的代码：

```
find_package(OpenCV REQUIRED COMPONENTS core imgcodecs)
```

修改为：

```
find_package(OpenCV REQUIRED COMPONENTS core imgcodecs imgproc)
```

原来的头文件搜索路径和链接配置不需要修改：

```
target_include_directories(vision_cli PRIVATE ${OpenCV_INCLUDE_DIRS})
target_link_libraries(vision_cli PRIVATE ${OpenCV_LIBS})
```

因为重新配置 CMake 时，`${OpenCV_LIBS}` 会根据查找到的组件更新相关链接依赖。

**修改文件二：**`src/main/main.cpp`

在原来的 OpenCV 头文件下方增加：

```
#include <opencv2/imgproc.hpp>
```

暂时不修改任何业务逻辑。
## **编译验证**

在项目根目录执行：

```
cd build-host
cmake ..
cmake --build .
```

回答两个问题：

1. 为什么添加了 `#include <opencv2/imgproc.hpp>`，还需要在 CMake 中引入 `imgproc` 组件？
    
2. 为什么增加了 `imgproc` 组件，却不需要在 `target_link_libraries()` 中手动增加对应的库名？

1.包含头文件只能让编译器知道函数是如何声明的，但函数的具体实现通常位于第三方库中。因此还需要通过 CMake 查找并链接对应的库，否则源文件可能编译成功，但最终链接时会出现 undefined reference 错误。
2.因为 OpenCV 在被 find_package 找到之后，会根据指定的组件提供相应的链接库列表。我在 target_link_libraries 中使用的是 OpenCV_LIBS 变量，所以增加组件后，只需要重新执行 CMake 配置，不需要再手动维护每个库名。这样也有利于工程的跨平台移植和维护。

# **定义检测参数、校验并裁剪 ROI**
## **定义检测参数**

### **为什么需要检测参数？**

我们之前已经知道，需要根据标签所在的位置进行 ROI 裁剪。

但是程序本身并不知道标签在哪里，所以必须提供以下四个参数：

- `x`：区域左上角横坐标。
    
- `y`：区域左上角纵坐标。
    
- `width`：区域宽度。
    
- `height`：区域高度。

当前阶段，建议先使用固定参数完成检测流程，后续再按照开发路线实现 JSON 配置读取。
### **参数定义方式**

在 `src/main/main.cpp` 中，图像读取成功并完成空图像检查之后，增加：

```
const int roi_x = 100;
const int roi_y = 100;
const int roi_width = 200;
const int roi_height = 150;
```

以上数值是教学示例，并非原始项目规定的 ROI 参数。实际数值需要根据你的样本图片调整。

这里使用 `const`，是因为在当前单次检测过程中，这些参数初始化之后不应该被修改。

将参数独立定义，也比直接写：

```
cv::Rect roi(100, 100, 200, 150);
```

更容易阅读、检查和进行后续配置化改造。

目前不急于引入专门的配置类，避免在功能尚未复杂时过度设计。
## **ROI 边界检查**

这是本步骤最值得掌握的部分。
### **为什么不能直接裁剪？**

假设我们读取到一张宽640、高480的图像。

```
cv::Rect roi(600, 400, 100, 100);
cv::Mat roi_image = image(roi);
```

这个 ROI 的右边界是700，下边界是500，已经超出了原始图像范围。

OpenCV 在执行裁剪时可能抛出 `cv::Exception` 异常。如果异常未被捕获，程序可能异常终止。

对于工业质检软件，我们不能因为一项无效的检测参数就让程序直接崩溃。

因此，需要在调用 OpenCV 接口之前主动检查输入是否合法。

这就是**防御性编程**的一种体现。
### **合法 ROI 必须满足哪些条件？**

一个 ROI 必须同时满足：

```
roi_x >= 0
roi_y >= 0
roi_width > 0
roi_height > 0
roi_x + roi_width <= image.cols
roi_y + roi_height <= image.rows
```

|条件|目的|
|---|---|
|`roi_x >= 0`|左边界不能越界|
|`roi_y >= 0`|上边界不能越界|
|`roi_width > 0`|区域必须具有有效宽度|
|`roi_height > 0`|区域必须具有有效高度|
|`roi_x + roi_width <= image.cols`|右边界不能越界|
|`roi_y + roi_height <= image.rows`|下边界不能越界|
### **进一步思考：整数溢出**

上面的判断符合数学逻辑，但是还存在一个潜在的工程问题。

```
roi_x + roi_width <= image.cols
```

如果 `roi_x` 和 `roi_width` 都是非常大的 `int` 数值，两者相加可能发生有符号整数溢出。在 C++ 中，这属于未定义行为。

因此，更稳健的写法是先判断起点，再使用减法检查剩余空间：

```
const bool roi_valid =
    roi_x >= 0 &&
    roi_y >= 0 &&
    roi_width > 0 &&
    roi_height > 0 &&
    roi_x < image.cols &&
    roi_y < image.rows &&
    roi_width <= image.cols - roi_x &&
    roi_height <= image.rows - roi_y;
```

这里利用了 `&&` 的短路求值机制。

如果前面的条件为 `false`，后面的表达式就不会继续执行。因此，只有在起点合法的情况下，才会计算剩余的图像宽度和高度。

你不需要深入学习整数溢出的全部知识，但需要理解为什么实际工程代码有时不会采用最直观的数学表达式。

回答这五个问题。

**第1题**

为什么 ROI 的宽度和高度必须大于0，而不能只是大于或等于0？

**第2题**

假设原图宽640、高480，以下 ROI 是否合法？为什么？

```
cv::Rect roi(540, 380, 100, 100);
```

**第3题**

为什么我们推荐使用下面的判断：

```
roi_width <= image.cols - roi_x
```

而不是直接使用：

```
roi_x + roi_width <= image.cols
```

**第4题**

在下面的表达式中，如果 `roi_x` 为负数，第二个条件还会执行吗？为什么？

```
roi_x >= 0 &&
roi_width <= image.cols - roi_x
```

**第5题**

如果 ROI 校验失败，应该将产品判定为 NG，还是报告程序检测失败？为什么？

我的回答
1.如果等于0那不就没图像了
2.合法,因为ROI在原图范围内
3.因为两者相加可能会发生溢出
4.不会 因为与运算只要一个不满足整个式子就不满足
5.程序检测失败,因为这不是业务逻辑

ROI 是用来提取图像中有效检测区域的。如果宽度或者高度为0，就意味着这个区域没有有效像素，后续的灰度转换和均值计算也就失去了意义，所以必须保证宽度和高度都大于0。

这个 ROI 是合法的，因为 OpenCV 的 Rect 使用左闭右开的区域表示方式。虽然起点加宽度等于640，但实际访问的最后一个像素横坐标是639，所以没有发生越界。

如果直接将 ROI 的起点和宽度相加，当输入参数特别大时可能发生整数溢出。所以我会先检查起点是否合法，再计算从起点到图像边界的剩余空间，判断宽度是否超过这个空间。这样边界检查会更加可靠。

C++ 的逻辑与运算符具有短路求值特性。如果左侧条件已经为 false，右侧表达式就不会执行。在项目中可以利用这个特点，先检查参数是否合法，再执行依赖这些参数的计算，避免不安全的操作。

ROI 参数非法意味着程序无法提取正确的检测区域，因此根本没有完成有效的产品检测。如果直接判定为 NG，就会把系统配置错误误认为产品质量问题。所以我会单独报告检测失败，将业务判定结果和程序执行状态区分开。
## **明确代码插入位置**

本次只修改：

```
edge_vision/
└── src/
    └── main/
        └── main.cpp
```

保持已有图像读取逻辑不变，在图像读取成功并通过空图像检查之后，加入 ROI 处理逻辑。
![[Pasted image 20261228163928.png]]
## **第一段：定义参数**

```
const int roi_x = 100;
const int roi_y = 100;
const int roi_width = 200;
const int roi_height = 150;
```

暂时采用固定参数。这些数值是建议示例，后续需要根据实际标签位置调整，并通过配置文件实现参数管理。
## **第二段：检查参数**

```
const bool roi_valid =
    roi_x >= 0 &&
    roi_y >= 0 &&
    roi_width > 0 &&
    roi_height > 0 &&
    roi_x < image.cols &&
    roi_y < image.rows &&
    roi_width <= image.cols - roi_x &&
    roi_height <= image.rows - roi_y;
```

这里特意使用一个 `bool` 变量保存检查结果，而不是将所有判断直接写在 `if` 中。

主要是因为：

- `roi_valid` 能清楚地表达变量的业务含义。
    
- 调试时可以直接查看参数校验结果。
    
- 将校验逻辑与错误处理逻辑分开，便于阅读。
    

这属于可读性设计，不是语法上的强制要求。

**第三段：错误处理与 ROI 裁剪**
在 `src/main/main.cpp` 中，图像读取成功并完成空图像检查之后，新增以下代码。

```
// 1. 定义 ROI 检测参数
const int roi_x = 100;
const int roi_y = 100;
const int roi_width = 200;
const int roi_height = 150;

// 2. 检查 ROI 参数是否合法
const bool roi_valid =
    roi_x >= 0 &&
    roi_y >= 0 &&
    roi_width > 0 &&
    roi_height > 0 &&
    roi_x < image.cols &&
    roi_y < image.rows &&
    roi_width <= image.cols - roi_x &&
    roi_height <= image.rows - roi_y;

// 3. 处理非法 ROI
if (!roi_valid) {
    std::cerr << "Error: Invalid ROI." << std::endl;
    return 1;
}

// 4. 构造并裁剪 ROI
const cv::Rect roi(
    roi_x,
    roi_y,
    roi_width,
    roi_height
);

cv::Mat roi_image = image(roi);

// 5. 输出 ROI 信息
std::cout << "ROI width: "
          << roi_image.cols << std::endl;

std::cout << "ROI height: "
          << roi_image.rows << std::endl;

std::cout << "ROI channels: "
          << roi_image.channels() << std::endl;
```

### **关键设计说明**

- `return 1`：表示程序无法正常完成检测，同时退出当前函数，不再执行后续裁剪。
    
- `const cv::Rect roi`：表示本次检测过程中不修改区域的位置和尺寸。
    
- `image(roi)`：创建共享像素数据的 ROI 对象，不进行深拷贝。
    
- 不需要手动调用 `release()`：局部 `Mat` 对象会通过 RAII 自动管理资源。

ROI 坐标仍然是临时示例参数，不代表实际标签位置。

## **一个工程设计思考题**

裁剪 ROI 时，我们有两种写法：

```
// 方案 A
cv::Mat roi_image = image(roi);
```

```
// 方案 B
cv::Mat roi_image = image(roi).clone();
```

当前项目后续只会读取 ROI 中的像素，并将灰度转换结果保存到另一个 `Mat` 对象中。

**你会选择哪一种方案？为什么？**

重点从以下角度思考：

- 数据是否共享。
    
- 是否需要独立的像素缓冲区。
    
- 内存开销。
    
- 图像资源生命周期。

在这个项目中，我选择直接通过 Mat 对象进行 ROI 裁剪，而不是调用 clone。因为后续只需要读取检测区域的像素，不需要修改原始图像。
直接裁剪属于浅拷贝，ROI 对象与原图共享同一块像素缓冲区，可以避免额外的内存分配和像素复制，这对于资源有限的嵌入式设备比较有意义。
同时，OpenCV 的 Mat 通过引用计数管理像素资源，只有最后一个共享该资源的 Mat 对象释放所有权时，才会真正释放内存，因此不需要手动管理这块图像内存。

# **实现 ROI 图像灰度转换**
### **depth()、channels() 和 type()**

|成员函数|返回内容|当前用途|
|---|---|---|
|`depth()`|单个通道的数据深度类型|判断灰度范围是否符合预期|
|`channels()`|每个像素的通道数量|决定是否需要灰度转换|
|`type()`|数据深度与通道数量组合后的类型|验证最终图像格式|

例如，假设我们有三张不同类型的图像：

| 图像类型   | `depth()` | `channels()` | `type()`   |
| ------ | --------- | ------------ | ---------- |
| 8位灰度图  | `CV_8U`   | 1            | `CV_8UC1`  |
| 8位彩色图  | `CV_8U`   | 3            | `CV_8UC3`  |
| 16位灰度图 | `CV_16U`  | 1            | `CV_16UC1` |

注意，`depth()` 返回的是 OpenCV 定义的数据深度类型编码，并不是直接返回数字8或者16。
### **为什么需要检查图像深度？**

之前我们通过以下方式读取图像：

```
cv::Mat image = cv::imread(
    image_path,
    cv::IMREAD_UNCHANGED
);
```

`IMREAD_UNCHANGED` 允许保留原始图像的通道数和像素深度，因此读取到的图像不一定是8位图像。

而我们当前的检测算法是基于0～255的灰度范围设计的。
![[Pasted image 20261228203240.png]]
假设后续检测阈值为120，如果直接将这个阈值用于16位图像，就可能产生错误的检测结果。

因此，当前实现建议只接受 `CV_8U` 图像。对于其他深度的图像，暂时报告不支持，而不是擅自转换或缩放像素值。

这是当前阶段的数据格式约束，不是说 OpenCV 无法处理16位图像。
# **真实项目代码实现**

**修改文件：** `src/main/main.cpp`

在上一阶段完成 ROI 裁剪和信息输出之后，新增以下代码。
## **检查像素深度**

```
if (roi_image.depth() != CV_8U) {
    std::cerr << "Error: Unsupported image depth."
              << std::endl;
    return 1;
}
```

不满足当前算法需要的数据格式时，直接停止检测。
## **创建灰度图像对象**

```
cv::Mat gray_roi;
```

这里调用的是 `cv::Mat` 的默认构造函数。

此时 `gray_roi` 已经是一个有效的 C++ 对象，但它还没有管理任何像素数据。

后续根据输入图像类型，通过浅拷贝或者灰度转换让它获得图像数据
## **根据通道数量分别处理**

```
if (roi_image.channels() == 1) {
    gray_roi = roi_image;
} else if (roi_image.channels() == 3) {
    cv::cvtColor(
        roi_image,
        gray_roi,
        cv::COLOR_BGR2GRAY
    );
} else {
    std::cerr << "Error: Unsupported channel count."
              << std::endl;
    return 1;
}
```
这里实际上存在两种不同的资源管理行为。
![[Pasted image 20261228203452.png|700]]
## **输出转换结果**

```
std::cout << "Gray ROI width: "
          << gray_roi.cols << std::endl;

std::cout << "Gray ROI height: "
          << gray_roi.rows << std::endl;

std::cout << "Gray ROI channels: "
          << gray_roi.channels() << std::endl;
```

正常情况下，转换前后的宽度和高度应当一致，输出通道数必须为1。

1. 为什么只检查 `roi_image.channels() == 1`，还不能确定它就是我们需要的8位灰度图像？
    
2. 执行 `cv::Mat gray_roi;` 之后，此时是否已经分配了图像像素缓冲区？
    
3. 在单通道情况下，`gray_roi = roi_image;` 是初始化、拷贝赋值还是移动赋值？是否会复制像素数据？
    
4. 在三通道情况下，`cv::cvtColor()` 将结果保存到 `gray_roi` 中，此时 `gray_roi` 和 `roi_image` 是否还共享同一块像素缓冲区？为什么？

我的回答:
1.因为这只是通道数 并不代表是8位
2.否,此时只是创建了一个Mat对象
3.拷贝赋值,不会复制像素数据,共享一份数据
4.否,因为一个是BGR图像,一个是GRAY图像,他们数据都不一样 更别谈共享一块像素缓冲区了

通道数量只能说明一个像素包含几个通道，不能说明每个通道的数据类型。由于当前项目的灰度阈值是按照0到255的范围设计的，所以除了检查通道数量，还需要检查像素深度，确保后续检测算法处理的是预期格式的图像。

Mat 的默认构造只是创建一个空的图像管理对象，并没有实际分配像素缓冲区。后续可以通过赋值让它共享已有图像数据，也可以通过 OpenCV 的图像处理函数让它获得新的像素数据。

因为 gray_roi 已经通过默认构造函数完成了初始化，而右侧的 roi_image 是一个左值，所以这里调用的是 Mat 的拷贝赋值运算符。OpenCV 的 Mat 默认采用浅拷贝机制，因此赋值后两个对象共享同一块像素缓冲区，并通过引用计数管理资源，不会复制实际的图像数据。

在当前项目中，灰度转换需要根据 B、G、R 三个通道计算新的灰度值。由于目标 Mat 对象最初为空，cvtColor 会为它分配新的单通道像素缓冲区，并保存转换结果。因此源图像和灰度图像不再共享像素数据，原始图像也不会被修改。
# **灰度均值检测的本质**

## **为什么能够通过灰度均值检测标签？**

当前检测方法建立在一个业务假设上：

- 产品存在标签时，检测区域整体较亮。
    
- 产品缺少标签时，检测区域整体较暗。

因此，我们可以寻找一个合适的阈值，将两种情况区分开来。
## **阈值如何确定？**

假设通过实际检测收集到了以下数据：

|样本类型|样本1|样本2|样本3|样本4|样本5|
|---|---|---|---|---|---|
|OK 样本|175|185|192|168|180|
|NG 样本|65|72|85|91|78|

可以发现：

- OK 样本最小均值：168。
    
- NG 样本最大均值：91。
    

那么，一个初步的候选阈值可以取两者的中间值：

![[Pasted image 20261228212032.png]]
可以暂时取130，再使用其他样本进一步验证。
## **工业质检中的两种错误**

这是你在面试中介绍视觉质检项目时应当掌握的业务知识。

|错误类型|实际产品|检测结果|后果|
|---|---|---|---|
|漏检|NG|OK|不合格品流入下一工序|
|误判（误剔除）|OK|NG|合格品被错误剔除|

在当前检测规则下：

- 阈值过低，容易导致漏检。
    
- 阈值过高，容易导致合格品误判。
    

但并不是所有情况下都能找到一个完美的阈值。如果两类样本的灰度均值范围相互重叠，就说明单纯依靠灰度均值可能不足以完成可靠的检测。

### **4.1 定义检测阈值**

```
const double threshold = 120.0;
```

120.0 是当前阶段的临时初始值，并非已经完成样本标定的生产阈值。

后续将与 ROI 参数一起纳入配置管理。

### **4.2 计算灰度均值**

```
const double mean_value = cv::mean(gray_roi)[0];
```

这行代码可以拆解为两个操作：

```
cv::Scalar mean_result = cv::mean(gray_roi);
double mean_value = mean_result[0];
```

由于前面已经统一了图像格式，因此这里不需要再次区分通道数量。

### **4.3 实现核心业务判定**

```
const bool is_ok = mean_value >= threshold;
```

这里使用一个布尔变量来保存检测结果，而不是直接在输出语句中进行比较。

这样做可以方便后续其他模块使用检测结果，例如：

- 界面显示 OK 或 NG。
    
- 保存检测记录。
    
- 控制 LED、蜂鸣器。
    
- 发送网络消息。
    

这些功能将在后续小目标中实现，此时不需要提前编写。

### **4.4 输出检测结果**

```
std::cout << "Gray mean: "
          << mean_value << std::endl;

std::cout << "Threshold: "
          << threshold << std::endl;

std::cout << "Result: "
          << (is_ok ? "OK" : "NG")
          << std::endl;

return 0;
```

无论产品最终是 OK 还是 NG，只要检测正常完成，程序都返回0。

期望输出示例：

```
Gray mean: 185.6
Threshold: 120
Result: OK
```

或者：

```
Gray mean: 72.3
Threshold: 120
Result: NG
```

**为什么使用独立的 bool 变量保存检测结果？**
因为检测结果不仅需要输出到终端，后续还需要被界面、数据库和设备控制等模块使用。所以我会先完成业务判定，将结果保存下来，再交给其他模块使用。这样可以避免重复编写判断逻辑，也方便后续修改检测规则和扩展功能。





