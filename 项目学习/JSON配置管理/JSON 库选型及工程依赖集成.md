## **JSON 库技术选型**

C++17 标准库本身没有提供通用的 JSON 解析器，因此需要引入第三方库。

常见的选择包括：

|JSON 库|主要特点|当前项目适用性|
|---|---|---|
|nlohmann/json|现代 C++ 接口、支持单头文件集成|推荐|
|JsonCpp|成熟的 C++ JSON 库，通常单独构建或链接|可以使用|
|cJSON|使用 C 语言接口，需要关注对象释放|可以使用，但不是首选|
|RapidJSON|关注解析性能，接口相对复杂|当前没有必要优先采用|
### **推荐方案：nlohmann/json**

建议当前项目使用 **nlohmann/json 3.12.0 的单头文件版本**。

该库支持 C++11 及以上标准，官方编译器兼容列表覆盖 GCC 7 系列，并支持直接集成头文件。3.12.0 是官方发布的正式版本。

GitHub 官方项目：[nlohmann/json](https://github.com/nlohmann/json?utm_source=chatgpt.com)

选择它主要考虑以下因素：

- API 比较直观，容易结合已经学习的现代 C++ 知识。
    
- 不需要额外编译 JSON 动态库。
    
- 方便在 Ubuntu 和 ARM 开发板之间移植源码。
    
- 当前项目的 JSON 配置数据量很小，没有必要过度追求解析性能。
    
- 可以固定依赖版本，避免不同开发环境使用不同版本。

**说明：这是我的技术选型建议，目前尚未重新核对原始文档是否指定了其他 JSON 库。如果项目文档已有明确选型，应优先遵循项目。实际 ARM 工具链的兼容性仍需要在交叉编译阶段验证。**
# **什么是 Header-only 库？**

Header-only 即**仅头文件库**。这类库可以将使用所需的实现放在头文件中，不要求开发者额外构建和链接一个独立的库文件。
## **比之前使用的 OpenCV**
![[Pasted image 20261229112558.png]]
对于之前的 OpenCV，我们需要：
```
#include <opencv2/core.hpp>
```

同时在 CMake 中配置：

```
target_link_libraries(vision_cli PRIVATE ${OpenCV_LIBS})
```

而使用 nlohmann/json 的单头文件集成方式时，只需要让编译器能够找到：

```
#include <nlohmann/json.hpp>
```

不需要额外链接一个 `libjson.so`。
## **为什么 Header-only 库能够这样使用？**

这里正好可以复习你之前学习过的**模板实例化与编译链接机制**。

例如：

```
template <typename T>
T add(T a, T b)
{
    return a + b;
}
```

当编译器看到：

```
int result = add(10, 20);
```

并且能够看到模板定义时，就可以根据实际类型进行实例化，生成相应的代码。

nlohmann/json 大量使用了模板和内联函数等机制，使所需实现能够随使用它的源文件一起编译。
![[Pasted image 20261229112953.png]]
注意：Header-only 并不意味着不需要链接过程，只是**不需要额外链接这个第三方库的独立二进制文件**。

它的缺点是大型头文件可能增加编译时间，也不意味着生成的程序一定更小。
# **真实项目中的依赖集成方案**

## **工程目录调整**

建议新增 `third_party` 目录，统一保存项目直接引入的第三方源码依赖。

```
edge_vision/
├── CMakeLists.txt
├── src/
│   └── main/
│       └── main.cpp
├── third_party/             # 新增
│   └── nlohmann/
│       └── json.hpp
├── samples/
└── build-host/
```

`third_party` 是常见的工程目录命名方式，用于存放非本项目自行开发的第三方代码。

这样做有一个重要好处：未来使用 ARM 交叉编译器构建项目时，可以继续使用同一份 JSON 库头文件，而不需要在开发板上单独安装 JSON 动态库。
## **修改 CMakeLists.txt**

在原有配置的基础上，增加：

```
target_include_directories(
    vision_cli PRIVATE
    ${PROJECT_SOURCE_DIR}/third_party
)
```

这里复习一下参数含义：

| 参数                      | 含义            |
| ----------------------- | ------------- |
| `vision_cli`            | 需要使用该头文件的构建目标 |
| `PRIVATE`               | 头文件搜索路径用于当前目标 |
| `${PROJECT_SOURCE_DIR}` | 当前项目的源码根目录    |
| `/third_party`          | 第三方头文件所在的搜索目录 |

然后在 `src/main/main.cpp` 中增加：

```
#include <nlohmann/json.hpp>
```

编译器会根据配置搜索：

```
third_party/nlohmann/json.hpp
```

由于本项目采用直接引入单头文件的方式，不需要额外添加 JSON 库的 `find_package()` 或 `target_link_libraries()` 配置。

官方也提供通过 CMake interface target 集成该库的方式，但对于我们目前的工程规模和 CMake 3.10.2 环境，直接引入单头文件比较简单。

















