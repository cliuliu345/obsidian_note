## **Make 的基本语法**

CMake 有自己的脚本语言，不属于 C++ 语言。

它的基本命令格式是：

```
命令名称(参数1 参数2 参数3)
```

例如：

```
set(CMAKE_CXX_STANDARD 17)
```

其中：

- `set` 是命令名称。
    
- `CMAKE_CXX_STANDARD` 是变量名称。
    
- `17` 是变量的值。
    

CMake 还有几个基本语法特点：

- 参数通常使用空格或换行分隔。
    
- 命令末尾不需要分号。
    
- 使用 `#` 编写注释。
    
- 命令名称不区分大小写，但变量名称区分大小写。
    

```
# 设置 C++ 标准
set(CMAKE_CXX_STANDARD 17)
```

因此，不要把 C++ 的语法习惯直接套用到 CMake 中。
## **声明 CMake 最低版本**

```
cmake_minimum_required(VERSION 3.10)
```

### **参数含义**

- `VERSION`：指定版本要求的关键字。
    
- `3.10`：允许使用的最低 CMake 版本。
    

假设你的 Ubuntu 安装了 CMake 3.22，则满足该要求。

如果安装的是 CMake 3.5，则 CMake 会提示版本不符合要求，停止配置项目。

### **在当前项目中的作用**

我们的项目需要考虑较早版本的 Ubuntu 开发环境，因此暂定使用 CMake 3.10 作为最低版本。

需要注意，这条命令**不会安装或升级 CMake**，也不会自动升级编译器。

## **四、声明项目——**`project()`

```
project(edge_vision LANGUAGES CXX)
```

### **参数含义**

|参数|含义|
|---|---|
|`edge_vision`|项目名称|
|`LANGUAGES`|指定项目使用的编程语言|
|`CXX`|表示 C++ 语言|

CMake 中使用 `CXX` 表示 C++，使用 `C` 表示 C 语言。

如果一个工程同时包含 C 和 C++ 源代码，可以写成：

```
project(edge_vision LANGUAGES C CXX)
```
### **工作原理**

执行 `project()` 时，CMake 会根据指定的语言初始化相应的构建环境，并在首次配置时检测对应的编译器。

也就是说，当我们指定 `CXX` 时，CMake 就知道需要为 C++ 代码配置编译工具。
### **一个容易混淆的地方**

**项目名称不等于最终生成的可执行文件名称。**

我们的项目名称可以是 `edge_vision`，而最终生成的程序可以叫：

- `vision_cli`：命令行程序。
    
- `vision_gui`：图形界面程序。
    

未来这两个程序都属于同一个项目。
![[Pasted image 20261226221551.png]]
## **CMake 变量——**`set()`

### **5.1 定义变量**

基本语法：

```
set(变量名称 变量值)
```

例如：

```
set(APP_NAME vision_cli)
```

这就定义了一个名为 `APP_NAME`、值为 `vision_cli` 的变量。

### **5.2 读取变量**

CMake 使用 `${变量名}` 获取变量的值。

```
set(APP_NAME vision_cli)

message(${APP_NAME})
```

这里的 `message()` 用于在 CMake 配置过程中输出信息。

期望输出：

```
vision_cli
```

注意，CMake 变量不等同于 C++ 变量。它们主要用于配置和生成构建规则，不会自动成为 C++ 程序中的变量。
### **指定 C++17 编译标准**

我们的项目会使用以下两个配置：

```
set(CMAKE_CXX_STANDARD 17)

set(CMAKE_CXX_STANDARD_REQUIRED ON)
```

逐条理解：

**第一条：**

```
set(CMAKE_CXX_STANDARD 17)
```

设置后续创建的 C++ 构建目标所使用的 C++ 标准为 C++17。

对于支持相应选项的 G++ 编译器，CMake 会在需要时为编译命令添加类似下面的参数：

```
-std=c++17
```

**第二条：**

```
set(CMAKE_CXX_STANDARD_REQUIRED ON)
```

要求构建目标必须满足指定的 C++ 标准，避免 CMake 在不支持所请求标准的情况下退回较早的标准。

这里的 `ON` 可以理解为开启这个要求。
## **构建目标（Target）**

这是本阶段**最重要的知识点**。

在 CMake 中，构建目标是构建系统需要生成或管理的对象。

以后我们的工程中会存在多种目标：

| 构建目标                | 类型    | 职责     |
| ------------------- | ----- | ------ |
| `vision_cli`        | 可执行程序 | 命令行检测  |
| `vision_gui`        | 可执行程序 | 图形界面   |
| `vision_inspection` | 库     | 视觉检测核心 |
| `vision_recipe`     | 库     | 配方解析   |

后两个库是指导清单中的建议命名，未来会根据实际架构创建。

### **为什么需要构建目标？**

因为不同的程序和模块可能使用不同的源文件、头文件和依赖库。

CMake 通过 Target 管理这些关系，而不是简单地将整个项目的所有源文件混在一起编译。
## **创建可执行目标——**`add_executable()`

基本语法：

```
add_executable(目标名称 源文件列表)
```

结合我们的真实项目：

```
add_executable(vision_cli
    src/main/main.cpp
)
```

这条命令告诉 CMake：

> 创建一个名为 `vision_cli` 的可执行目标，将 `src/main/main.cpp` 作为其源文件。

这里的路径是相对于当前 `CMakeLists.txt` 所在源码目录的路径。

假设以后项目增加了配方解析模块和检测引擎，概念上可以这样添加源文件：

```
add_executable(vision_cli
    src/main/main.cpp
    src/core/recipe_parse/recipe.cpp
    src/core/inspection_core/inspection_engine.cpp
)
```
![[Pasted image 20261226221830.png]]
注意三个问题：

1. `add_executable()` 只是声明构建目标，并不会立即执行编译。
    
2. 一般不需要将普通 `.hpp` 头文件单独作为编译单元，它们会通过 `#include` 被源文件包含。
    
3. 随着项目规模扩大，我们会将配方解析和检测引擎拆成独立的库目标，而不是一直向 `add_executable()` 添加所有模块的源文件。

第三点等到实际模块化开发时再深入学习。
## **将本阶段知识串联起来**

目前，你已经能够理解以下 CMake 配置片段：

```
cmake_minimum_required(VERSION 3.10)

project(edge_vision LANGUAGES CXX)

set(CMAKE_CXX_STANDARD 17)
set(CMAKE_CXX_STANDARD_REQUIRED ON)

add_executable(vision_cli
    src/main/main.cpp
)
```

它描述了四件事情：

1. 工程要求使用什么版本的 CMake。
    
2. 工程叫什么名字，使用什么语言。
    
3. 工程采用什么 C++ 标准。
    
4. 工程需要生成什么可执行程序，以及该程序由哪些源文件构成。
    

这还不是最终的项目构建文件，因为我们尚未配置第三方库依赖。

**现在只需要读懂它，暂时不需要创建文件或进行编译。**
## **本阶段掌握检查**

请用自己的话回答以下五个问题。

1. `cmake_minimum_required(VERSION 3.10)` 是否会自动安装 CMake 3.10？
    
2. `project(edge_vision LANGUAGES CXX)` 中的项目名称，是否决定了最终可执行文件的名称？
    
3. 下面两条命令分别有什么作用？为什么需要第二条？
    ```
    set(CMAKE_CXX_STANDARD 17)
    set(CMAKE_CXX_STANDARD_REQUIRED ON)
    ```
    
4. 什么是 CMake 的 Target？一个项目是否可以包含多个 Target？
    
5. 下面的命令执行时，是否立即开始编译 `main.cpp`？它实际上完成了什么工作？
    ```
    add_executable(vision_cli src/main/main.cpp)
    ```
1.不会 2.不决定
3.第一条用于指定c++标准  `CMAKE_CXX_STANDARD_REQUIRED ON` 的准确作用是禁止 CMake 在无法满足指定标准时，自动退回较早的 C++ 标准。
4.一个项目既可以只有一个 Target，也可以包含多个 Target。我们的项目最终就会包含多个可执行目标和库目标。
5.没有，他只是构建了声明 声明构建目标及其所需要的源文件
























