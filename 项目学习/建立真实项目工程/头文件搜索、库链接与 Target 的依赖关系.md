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































