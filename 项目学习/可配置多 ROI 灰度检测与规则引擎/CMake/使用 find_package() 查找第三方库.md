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
![[Pasted image 20261227215531.png]]

CMake 查找第三方库主要有两种模式：

|模式|基本原理|
|---|---|
|Module 模式|使用类似 `FindOpenCV.cmake` 的查找脚本|
|Config 模式|使用第三方库提供的 `OpenCVConfig.cmake` 等配置文件|

目前只需要知道这两种模式的区别，不需要学习内部搜索规则。

等到小目标 12 进行交叉编译时，我们会实际接触原文中的 `FindOpenCV.cmake` 文件。
## `find_package()` **的必要语法**

结合当前项目，我们使用：

```
find_package(OpenCV REQUIRED COMPONENTS core imgcodecs)
```

逐个理解参数：

|参数|含义|
|---|---|
|`OpenCV`|要查找的第三方库名称|
|`REQUIRED`|必须找到，否则停止 CMake 配置|
|`COMPONENTS`|指定所需要的库组件|
|`core`|OpenCV 核心模块|
|`imgcodecs`|OpenCV 图像文件编解码模块|

### **为什么要指定组件？**

OpenCV 是一个功能非常丰富的第三方库，包含图像处理、图像读取、视频处理等多个模块。

当前我们只需要能够在内存中管理图片，并从文件中读取图片。

因此，只要求当前功能必需的组件：

- `core`
    
- `imgcodecs`
    

等到后续实现灰度转换等功能时，再增加 `imgproc` 组件。

这正是项目驱动式开发中的一种实践：**按实际功能引入依赖，而不是提前引入所有模块。**
## **查找到 OpenCV 后会得到什么？**

OpenCV 的 CMake 包配置通常会提供以下变量：

|变量|含义|
|---|---|
|`OpenCV_FOUND`|是否成功找到 OpenCV|
|`OpenCV_VERSION`|OpenCV 版本|
|`OpenCV_INCLUDE_DIRS`|头文件搜索目录|
|`OpenCV_LIBS`|需要链接的库或目标列表|

例如，我们可以通过之前学习过的 `message()` 查看查找结果：

```
message(STATUS "OpenCV version: ${OpenCV_VERSION}")
message(STATUS "OpenCV includes: ${OpenCV_INCLUDE_DIRS}")
message(STATUS "OpenCV libraries: ${OpenCV_LIBS}")
```

其中 `STATUS` 表示输出普通的 CMake 配置状态信息。

假设 OpenCV 安装和配置正确，可能输出：

```
-- OpenCV version: 4.5.4
-- OpenCV includes: /usr/include/opencv4
-- OpenCV libraries: opencv_core;opencv_imgcodecs
```

以上是示意结果，实际内容以你的安装环境为准。
## **如何将查找到的库配置给项目？**

这是本阶段最重要的部分。

将之前学习过的三个命令结合起来：

```
find_package(OpenCV REQUIRED COMPONENTS core imgcodecs)

add_executable(vision_cli
    src/main/main.cpp
)

target_include_directories(vision_cli PRIVATE
    ${OpenCV_INCLUDE_DIRS}
)

target_link_libraries(vision_cli PRIVATE
    ${OpenCV_LIBS}
)
```

整个过程可以分为四个步骤：
![[Pasted image 20261227220118.png]]
注意：

`find_package()` **负责查找第三方库，但不会自动将第三方库链接到我们的** `vision_cli` **目标中。**

查找库和使用库是两个不同的操作。
## **如果找不到第三方库怎么办？**

假设执行 `cmake ..` 时出现：

```
Could not find a package configuration file
provided by "OpenCV"
```

这说明 CMake 在配置阶段没有成功找到 OpenCV 的包配置。

常见原因有：

- 没有安装 OpenCV 开发库。
    
- OpenCV 安装在非默认搜索位置。
    
- 缺少对应的 CMake 包配置文件。
    

如果已经确定 `OpenCVConfig.cmake` 所在目录，也可以在配置时告诉 CMake：

```
cmake .. -DOpenCV_DIR=/path/to/opencv/cmake
```

这里：

- `-D`：在命令行中设置 CMake 缓存变量。
    
- `OpenCV_DIR`：指定包含 OpenCV 包配置文件的目录。
    
- 后面的路径需要替换成真实路径。
    

目前知道这种排查思路即可，等实际遇到问题时再进行操作。
## **本阶段掌握检查**

请回答以下四个问题：

1. 为什么使用 `find_package()` 比直接硬编码第三方库的头文件和库文件路径更利于工程维护？
    
2. 下面这条命令中，`REQUIRED` 和 `COMPONENTS` 分别有什么作用？
    
    ```
    find_package(OpenCV REQUIRED COMPONENTS core imgcodecs)
    ```
    
3. 成功执行 `find_package(OpenCV REQUIRED)` 后，是否意味着 `vision_cli` 已经链接了 OpenCV？
    
4. `OpenCV_INCLUDE_DIRS` 和 `OpenCV_LIBS` 分别保存什么信息？应该传给哪个 CMake 命令？

1.因为同一个第三方库在不同开发环境中的安装路径可能不同。如果在 CMakeLists.txt 中直接写死头文件和库文件的绝对路径，那么更换开发环境时就可能需要修改构建文件。
使用 `find_package()` 可以让 CMake 根据当前环境查找库的配置信息，再将获取到的头文件目录和库依赖配置给构建目标，从而提高工程的可移植性和可维护性。这对于我们后续从 Ubuntu 主机移植到 ARM 开发板尤其重要。

2.`REQUIRED` 表示该第三方库是当前项目必需的依赖，如果没有找到，CMake 就会停止配置并报错。
`COMPONENTS` 用于指定项目所需要的库组件。比如 OpenCV 包含很多功能模块，而我的项目初期只需要管理和读取图像，所以只查找 core 和 imgcodecs 模块，后续有新的图像处理需求时再增加其他组件。

3.不一定。`find_package()` 主要负责查找第三方库，并获取其头文件目录、库信息或者导入目标等构建信息。
找到库之后，还需要通过 `target_link_libraries()` 等命令将依赖配置给具体的构建目标。最终在实际构建阶段才会执行链接操作。
所以查找库、配置目标依赖和实际执行链接是不同的过程。

4.`OpenCV_INCLUDE_DIRS` 保存的是 OpenCV 的头文件搜索目录，可以通过 `target_include_directories()` 将这些目录配置给当前目标。
`OpenCV_LIBS` 保存的是需要链接的库或者库目标列表，通过 `target_link_libraries()` 将其配置给当前目标。
这样就不需要在 CMakeLists.txt 中手动写死 OpenCV 的具体安装路径和每一个库文件名称。
















