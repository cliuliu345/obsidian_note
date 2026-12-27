## **为什么包含头文件之后还需要链接库？**

首先复习已经学习过的 C++ 多文件编程。

假设我们的项目有一个头文件 `recipe.hpp`，其中包含函数声明：

```
void loadRecipe();
```

另一个源文件 `recipe.cpp` 中包含函数定义：

```
void loadRecipe()
{
    // 配方加载逻辑
}
```

在 `main.cpp` 中：

```
#include "recipe.hpp"

int main()
{
    loadRecipe();
    return 0;
}
```

这里需要解决两个不同阶段的问题。
![[Pasted image 20261226222340.png]]
头文件告诉编译器：

> 这个函数存在，它的名称、参数类型和返回值是什么。

而在链接阶段，链接器需要找到这个函数对应的定义。

因此，假如只执行：

```
g++ main.cpp -o vision_cli
```

虽然编译器能够通过头文件识别 `loadRecipe()`，但是链接器找不到函数定义，可能会报错：

```
undefined reference to `loadRecipe()'
```

这就是**链接错误**，而不是头文件找不到导致的编译错误。
## **第三方库是什么？**

第三方库和我们自己编写的模块本质上遵循相同的编译链接机制。

区别在于，第三方库的开发者已经为我们编写了大量功能，并通常提供编译好的库文件。

在 Linux 中，常见的文件类型如下：

| 文件类型          | 含义       |
| ------------- | -------- |
| `.h` / `.hpp` | 头文件      |
| `.cpp`        | C++ 源文件  |
| `.o`          | 目标文件     |
| `.a`          | 静态库      |
| `.so`         | 共享库（动态库） |

以未来需要使用的 OpenCV 为例，它会提供两类重要文件：

```
OpenCV
├── 头文件
│   └── opencv2/core.hpp
└── 库文件
    └── libopencv_core.so
```

其中头文件提供接口声明以及部分内联或模板实现，库文件包含已经编译好的功能实现。

所以，我们要使用 OpenCV 中由库实现的函数，通常需要：

1. 让编译器能够找到 OpenCV 的头文件。
    
2. 让链接器能够找到相应的库文件。

动态库在程序运行时如何加载，我们会在交叉编译阶段进一步学习。
## **头文件搜索——**`target_include_directories()`

### **4.1 为什么需要指定头文件搜索路径？**

假设当前工程存在以下目录：

```
edge_vision/
├── CMakeLists.txt
└── src/
    ├── main/
    │   └── main.cpp
    └── core/
        └── recipe_parse/
            └── recipe.hpp
```

在 `main.cpp` 中，我们希望这样包含头文件：

```
#include "core/recipe_parse/recipe.hpp"
```

但是编译器并不知道我们的 `src/` 目录应该作为头文件搜索的起点。

所以需要明确告诉编译器。

如果直接使用 G++，可以通过 `-I` 参数添加头文件搜索目录：

```
g++ -I./src ...
```

`-I./src` 表示将项目中的 `src/` 添加到头文件搜索路径中。
### **对应的 CMake 命令**

```
target_include_directories(vision_cli PRIVATE src)
```

基本语法：

```
target_include_directories(
    目标名称
    作用范围
    头文件搜索目录
)
```

逐个参数理解：

| 参数           | 含义             |
| ------------ | -------------- |
| `vision_cli` | 为哪个构建目标添加搜索路径  |
| `PRIVATE`    | 该搜索路径供当前目标自身使用 |
| `src`        | 要添加的头文件搜索目录    |
![[Pasted image 20261226224007.png]]
需要特别注意：

`target_include_directories()` **只解决头文件搜索问题，不负责链接库，也不会将目录中的所有源文件自动加入编译。**
## **库链接——**`target_link_libraries()`

### **5.1 G++ 如何链接第三方库？**

假设我们需要链接一个名叫 `libopencv_core.so` 的库。

G++ 命令中的：

```
-lopencv_core
```

表示请求链接名为 `opencv_core` 的库。

这里的 `-l` 参数通常不需要写库文件名称前面的 `lib` 和后面的 `.so` 或 `.a`。

如果库文件位于非默认搜索目录，还可以通过 `-L` 指定库搜索路径。

例如：

```
-L/path/to/library -lopencv_core
```

当前你只需要了解这些参数与 CMake 构建配置之间的对应关系，不需要手动维护大量编译命令。
### **对应的 CMake 命令**

```
target_link_libraries(vision_cli PRIVATE opencv_core)
```

基本语法：

```
target_link_libraries(
    目标名称
    作用范围
    库或其他链接目标
)
```

这条命令的含义是：

> 构建 `vision_cli` 时，需要链接 `opencv_core` 库。

前提是该库能被构建系统正确定位。

同样可以指定一个具体的库文件路径，例如：

```
target_link_libraries(vision_cli PRIVATE
    /path/to/library/libopencv_core.so
)
```

这里的路径仅用于解释语法，不是你电脑上的实际安装路径。
## **两个命令的核心区别**

| 对比项       | `target_include_directories()` | `target_link_libraries()`   |
| --------- | ------------------------------ | --------------------------- |
| 主要作用阶段    | 编译阶段                           | 链接阶段                        |
| 管理对象      | 头文件搜索目录                        | 库及链接依赖                      |
| 对应 G++ 参数 | `-I`                           | 如 `-l` 或具体库路径               |
| 配置错误的常见现象 | `No such file or directory`    | `undefined reference` 或找不到库 |

在实际项目中，这个区别对于排查问题非常重要。

比如出现：

```
fatal error: opencv2/core.hpp: No such file or directory
```

我们应首先检查头文件是否已经安装、头文件搜索路径是否正确。

而如果出现：

```
undefined reference to ...
```

则应检查函数定义是否存在、对应目标文件或库是否参与链接、接口是否匹配等问题。

它们并不是同一种错误。
## **理解** `PRIVATE`

你会发现，前面两个 CMake 命令中都存在 `PRIVATE`。

```
target_include_directories(vision_cli PRIVATE src)
```

```
target_link_libraries(vision_cli PRIVATE opencv_core)
```

`PRIVATE` 是 CMake 中用于控制构建依赖作用范围的关键字，与 C++ 类中的 `private` 访问权限没有直接关系。

CMake 有三种常见作用范围：

| 关键字         | 当前目标自身使用 | 传递给依赖当前目标的其他目标 |
| ----------- | -------- | -------------- |
| `PRIVATE`   | 是        | 否              |
| `PUBLIC`    | 是        | 是              |
| `INTERFACE` | 否        | 是              |

这里指的是构建使用要求的传播。静态库的链接依赖还存在一些具体规则，等我们真正拆分库目标时再讲解。

现阶段，`vision_cli` 是最终可执行程序，并不需要向其他目标传播这些使用要求，所以使用 `PRIVATE` 即可。

暂时不要求深入掌握 `PUBLIC` 和 `INTERFACE`。
## **本阶段掌握检查**

请你用自己的话回答以下五个问题。

1. 为什么 `#include` 一个第三方库的头文件后，通常还需要链接对应的库文件？
    
2. `target_include_directories()` 和 `target_link_libraries()` 分别解决什么问题？
    
3. 下面这条命令会不会自动将 `src` 目录中的所有 `.cpp` 文件加入编译？
    ```
    target_include_directories(vision_cli PRIVATE src)
    ```
4. 如果编译时提示 `No such file or directory`，而另一次构建提示 `undefined reference`，应该分别从哪个阶段分析问题？
    
5. CMake 中的 `PRIVATE` 表示什么？它和 C++ 类中的 `private` 有什么区别？

1.因为头文件和库文件在编译链接过程中承担的职责不同。头文件主要提供函数和类的声明，让编译器知道这些接口应该怎么使用，从而完成语法和类型检查。而库文件通常包含已经编译好的具体实现，链接器需要通过这些库找到对应的符号定义。
比如我的质检项目使用 OpenCV，仅包含 OpenCV 的头文件还不够，还需要链接对应的 OpenCV 库，否则可能会出现 `undefined reference` 链接错误。不过，像纯头文件库这种特殊情况，就不一定需要额外链接库文件。

2.`target_include_directories()` 主要用于给指定的构建目标设置头文件搜索路径，解决编译阶段找不到头文件的问题。
`target_link_libraries()` 主要用于给指定的构建目标配置库和链接依赖，解决链接阶段需要获取函数实

3.不会。`target_include_directories()` 只是告诉编译器应该到哪些目录中搜索头文件，并不会自动将目录中的源文件加入编译。
哪些源文件需要参与构建，通常是通过 `add_executable()`、`add_library()` 或者 `target_sources()` 等命令指定的。所以头文件搜索路径和源文件列表是两套不同的配置。

4.我一般会先根据报错判断问题发生在哪个阶段。如果是包含头文件时报 `No such file or directory`，我会优先检查头文件是否存在，以及头文件搜索路径是否配置正确。
如果出现 `undefined reference`，就说明问题通常发生在链接阶段。我会检查对应函数是否有定义、相关源文件是否参与编译、必要的库是否参与链接，以及函数声明和定义是否一致。
如果出现 `cannot find -lxxx`，则应该重点检查库文件是否安装，以及库文件的搜索路径是否正确。

5.CMake 中的 `PRIVATE` 用来控制构建依赖的作用范围，表示相关的头文件搜索路径或者编译使用要求主要供当前 Target 自身使用，不作为公开使用要求传递给其他依赖它的目标。
而 C++ 中的 `private` 是类的访问权限控制关键字，用于限制类成员的访问。
两者虽然名字相似，但一个属于构建系统的依赖管理，另一个属于 C++ 的封装机制，没有直接关系。

补充问题
**为什么可以成功生成** `main.o`**，却无法生成最终可执行文件？**
因为编译和链接是两个不同的阶段。对于普通外部函数，只要编译器能够通过头文件获取正确的函数声明，并且当前代码通过语法和类型检查，就可以生成目标文件。
但是目标文件中可能仍然存在尚未解析的外部符号引用。生成最终可执行文件时，链接器需要找到这些符号对应的定义。如果找不到，就会出现链接错误。

**链接器已经找到了库文件，还可能出现** `undefined reference` **吗？**
会。找到库文件并不代表库文件中一定包含当前程序需要的符号定义。
比如链接的库版本不匹配、缺少其他必要的依赖库、函数声明和定义不一致，都可能导致 `undefined reference`。因此出现这种错误时，我不会只检查库文件是否存在，还会进一步检查实际链接的库以及其中是否包含需要的符号。




