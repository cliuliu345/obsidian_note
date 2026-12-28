---
复习日期: 2026-12-23
首次学习日期: 2026-12-22
最近学习日期: 2026-12-22
---
C++ 中的 `assert`（断言）主要用于在程序运行时检查某个条件是否成立，帮助程序员发现逻辑错误，通常用于开发和调试阶段。

## **一、基本用法**

使用 `assert` 需要包含头文件 `<cassert>`。

```
#include <cassert>

assert(表达式);
```

- 如果表达式为 `true`，程序继续执行。
    
- 如果表达式为 `false`，程序输出断言失败的信息，并调用 `abort()` 终止程序。
    

例如：

```
#include <iostream>
#include <cassert>
using namespace std;

int main() {
    int x = 10;

    assert(x > 0);
    cout << "第一次检查通过" << endl;

    assert(x < 5);
    cout << "第二次检查通过" << endl;

    return 0;
}
```

运行结果类似：

```
第一次检查通过
Assertion failed: x < 5, file main.cpp, line 11
```

第二次断言失败，程序直接终止，后面的代码不会执行。

**二、执行流程**
![[Pasted image 20261222205429.png]]
## **三、常见使用场景**

### **1. 检查函数参数**

防止除数为零：

```
double divide(double a, double b) {
    assert(b != 0);
    return a / b;
}
```

### **2. 检查指针是否为空**

```
void func(int* p) {
    assert(p != nullptr);
    *p = 100;
}
```

### **3. 检查数组下标**

```
int arr[10];
int index = 5;

assert(index >= 0 && index < 10);

arr[index] = 100;
```

### **4. 添加自定义错误提示**

```
assert(b != 0 && "Divisor must not be zero");
```

断言失败时，表达式中的提示字符串通常也会被显示出来，方便定位问题。
## **四、NDEBUG 宏**

`assert` 实际上是一个宏，而不是普通函数。

如果在包含 `<cassert>` 之前定义了 `NDEBUG`，断言就会被禁用。

```
#define NDEBUG
#include <cassert>

int main() {
    assert(false);  // 不会终止程序
    return 0;
}
```

也可以通过编译选项禁用：

```
g++ main.cpp -DNDEBUG -o main
```

通常，Debug 版本启用断言，Release 版本禁用断言，具体取决于编译配置。

## **五、assert 和 if 的区别**

|对比项|assert|if|
|---|---|---|
|主要用途|发现程序逻辑错误|处理条件分支|
|条件不成立|终止程序（启用时）|执行相应分支|
|能否被 NDEBUG 禁用|能|不能|
|适合处理用户输入错误|不适合|适合|
|是否可以恢复执行|不能|可以|

例如，用户输入年龄，应当使用 `if` 进行合法性检查，而不是使用 `assert`，因为用户输入错误并不意味着程序本身存在逻辑错误。

## **六、注意事项**

**不要在 assert 中编写具有副作用的表达式。**

错误写法：

```
int x = 0;
assert(++x > 0);
```

如果断言被禁用，`++x` 也不会执行，导致程序在不同编译配置下产生不同的行为。

正确写法：

```
int x = 0;
++x;
assert(x > 0);
```

## **七、assert 与 static_assert 的区别**

C++11 引入了 `static_assert`，用于编译期断言。

```
static_assert(sizeof(int) >= 4, "int is too small");
```

|特性|assert|static_assert|
|---|---|---|
|检查时机|运行期|编译期|
|检查失败|程序终止|编译失败|
|能否检查运行时变量|能|不能|
|受 NDEBUG 影响|是|否|

**一句话总结：** `assert` 是程序员对代码中某个必须成立的条件作出的保证。如果这个条件不成立，就立即终止程序，从而尽早发现和定位 Bug。














