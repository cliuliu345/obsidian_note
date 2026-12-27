## **为什么需要** `find_package()`**？**

上一阶段，我们学习了如何手动指定头文件搜索路径和链接库：

```
target_include_directories(vision_cli PRIVATE
    /usr/include/opencv4
)

target_link_libraries(vision_cli PRIVATE
    opencv_core
    opencv_imgcodecs
)
```

这种方式存在一个问题：**不同开发环境中的第三方库安装位置可能不一样。**

例如，OpenCV 可能安装在以下位置：

```
/usr/include/opencv4/
```

也可能是：

```
/usr/local/include/opencv4/
```

而后续交叉编译时，OpenCV 又可能安装在 ARM 平台的 sysroot 中。

如果把这些路径全部硬编码在 `CMakeLists.txt` 中，更换开发环境就可能需要修改构建文件。

因此，我们希望让 CMake 自动查找第三方库，获取它们的头文件目录、库信息和版本等内容。

这就是 `find_package()` 的作用。
## `find_package()` **的工作原理**

很多第三方库在安装时，除了头文件和库文件，还会提供供 CMake 使用的配置文件。

以 OpenCV 为例，其相关文件可以简化理解为：

```
OpenCV 安装文件
├── include/
│   └── opencv2/
│       └── core.hpp
├── lib/
│   ├── libopencv_core.so
│   └── libopencv_imgcodecs.so
└── cmake/
    └── OpenCVConfig.cmake
```

其中，`OpenCVConfig.cmake` 可以向 CMake 提供 OpenCV 的构建配置信息。

当执行：

```
find_package(OpenCV REQUIRED)
```

CMake 会尝试查找 OpenCV 的包配置或对应的查找模块。
















