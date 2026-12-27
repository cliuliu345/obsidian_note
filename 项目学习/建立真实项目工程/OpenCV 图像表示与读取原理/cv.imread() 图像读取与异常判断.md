## **图像读取的基本原理**

我们平时存放在硬盘中的 JPG、PNG 等文件，通常并不是可以直接参与视觉计算的像素矩阵，而是按照相应图像格式编码后的数据。

因此，在执行检测算法之前，需要将图像文件解码成像素数据，并使用 `cv::Mat` 进行管理。
![[Pasted image 20261227231429.png]]
在我们的质检项目中，读取本地图像就是 CLI 检测流程的第一个业务环节。
## `cv::imread()` **的使用方法**

需要包含相应头文件：

```
#include <opencv2/imgcodecs.hpp>
```

基本调用形式：

```
cv::Mat image = cv::imread(filename, flags);
```

参数说明：

|参数|含义|
|---|---|
|`filename`|要读取的图像文件路径|
|`flags`|指定图像读取模式|
|返回值|`cv::Mat` 对象|

例如：

```
cv::Mat image = cv::imread(
    "samples/ok/001.png",
    cv::IMREAD_COLOR
);
```

这里的执行过程是：

1. OpenCV 根据路径读取图像文件。
    
2. 对文件数据进行解码。
    
3. 创建并返回管理像素数据的 Mat 对象。
    
4. 使用返回的 Mat 初始化 `image` 对象。

不需要我们自己解析 PNG 文件结构，也不需要手动为整张图片分配像素缓冲区。
## **三种常用的图像读取模式**

### **4.1** `cv::IMREAD_COLOR`

以常见的三通道 BGR 彩色图像形式读取。

```
cv::Mat image = cv::imread(
    image_path,
    cv::IMREAD_COLOR
);
```

如果读取的是普通灰度图像，通常也会转换为三个通道。

### **4.2** `cv::IMREAD_GRAYSCALE`

以单通道灰度图像形式读取。

```
cv::Mat image = cv::imread(
    image_path,
    cv::IMREAD_GRAYSCALE
);
```

如果原图是彩色图像，读取时会转换为灰度图像，不再保留完整颜色信息。

### **4.3** `cv::IMREAD_UNCHANGED`

尽可能按照原始图像的通道数和位深读取，不强制转换为三通道彩色图或单通道灰度图。

```
cv::Mat image = cv::imread(
    image_path,
    cv::IMREAD_UNCHANGED
);
```
## **为什么我们的项目选择** `IMREAD_UNCHANGED`**？**

虽然当前只需要实现灰度均值检测，但是后续还需要实现颜色面积检测。

如果一开始就使用：

```
cv::IMREAD_GRAYSCALE
```

那么原始图像中的颜色信息就会丢失，无法根据这张灰度图准确恢复原始颜色。

因此，本项目建议在入口处尽可能保留原始图像信息，再根据不同检测规则决定需要使用什么类型的图像。
![[Pasted image 20261227231601.png]]
这是为了后续算法扩展所做的设计选择，而不是 OpenCV 强制要求必须使用 `IMREAD_UNCHANGED`。

由于原始图像也可能是四通道或者 16 位等类型，后续执行具体的检测算法时，还需要检查输入图像的类型是否符合算法要求。
## **如何判断图像读取失败？**

如果文件不存在、文件损坏、没有读取权限或者图像无法解码，`cv::imread()` 通常会返回一个空的 Mat 对象。

因此，读取图片后不能直接假设读取成功。

需要进行判断：

```
cv::Mat image = cv::imread(
    image_path,
    cv::IMREAD_UNCHANGED
);

if (image.empty())
{
    std::cerr << "Failed to load image\n";
    return 1;
}
```

`empty()` 的作用是判断 Mat 对象是否为空。

在当前场景中：

- 返回 `true`：没有成功获得有效图像数据。
    
- 返回 `false`：Mat 中存在图像数据。
    

之所以需要检查，是因为如果继续对空图像进行 ROI 裁剪、颜色转换或者检测运算，就可能产生 OpenCV 异常。

对于少数可能直接抛出异常的读取情况，后续我们还会在程序入口补充异常处理。

在真实质检系统中，图片读取失败属于**系统执行错误**，而不是产品 NG。

这一点必须区分。

## **Linux 相对路径与图像读取**

你之前已经学习过 Linux 路径知识，这里结合项目进行简单复习。

假设工程目录如下：

```
edge_vision/
├── samples/
│   └── ok/
│       └── 001.png
└── build-host/
    └── vision_cli
```

如果当前工作目录是 `edge_vision/`，图片的相对路径是：

```
samples/ok/001.png
```

如果当前工作目录是 `build-host/`，则应该使用：

```
../samples/ok/001.png
```

**相对路径的解析是以程序运行时的当前工作目录为基准，而不是以源文件或者可执行文件所在目录为基准。**

后续如果图片读取失败，我们可以先通过以下命令排查：

```
pwd
ls -l ../samples/ok/001.png
```

- `pwd`：确认当前工作目录。
    
- `ls -l`：确认图片是否存在以及文件权限等信息。
    

这是后续实际项目调试中非常实用的排查方法。

回答以下五个问题：

1. `cv::imread()` 的主要作用是什么？它返回什么类型的对象？
    
2. `IMREAD_COLOR`、`IMREAD_GRAYSCALE` 和 `IMREAD_UNCHANGED` 有什么区别？
    
3. 为什么我们的项目建议使用 `IMREAD_UNCHANGED` 读取待检测图片，而不是直接读取成灰度图？
    
4. 为什么调用 `cv::imread()` 后需要使用 `empty()` 判断图片是否为空？读取失败应该判定为产品 NG 吗？
    
5. 程序使用相对路径读取图片时，是相对于源代码所在目录、可执行文件所在目录，还是程序运行时的当前工作目录？



















