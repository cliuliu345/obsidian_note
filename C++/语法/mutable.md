---
掌握状态: 熟悉
最近复习日期: 2026-12-24
复习日期: 2026-12-31
复习次数: 1
复习间隔: 7
---
在 C++ 中，`mutable` 关键字的意思是**可变的**。它主要用于允许某些成员变量在 `const` 对象或 `const` 成员函数中被修改。
## **为什么需要 mutable？**

首先看一个普通的 `const` 成员函数：

```
class A {
private:
    int x = 0;

public:
    void func() const {
        x++;  // 编译错误
    }
};
```

`func()` 后面的 `const` 表示该成员函数不能修改对象的普通非静态成员变量。

但是，如果给 `x` 加上 `mutable`：

```
class A {
private:
    mutable int x = 0;

public:
    void func() const {
        x++;  // 正确
    }
};
```

即使在 `const` 成员函数中，也可以修改 `x`。

**可以理解为** `mutable` **为成员变量提供了一个不受对象 const 限制的特权。**
## **在 const 对象中使用**
一、
```
#include <iostream>
using namespace std;

class A {
public:
    int x = 10;
    mutable int y = 20;
};

int main() {
    const A obj;

    obj.x = 100;  // 错误
    obj.y = 200;  // 正确

    cout << obj.y << endl;
}
```

输出：

```
200
```
二、

```
class CameraConfig
{
private:
    int exposure_ = 100;

    mutable int readCount_ = 0;

public:
    int getExposure() const
    {
        ++readCount_;

        return exposure_;
    }

    int getReadCount() const
    {
        return readCount_;
    }
};
```

虽然 `getExposure()` 是常量成员函数，但是它仍然可以修改 `readCount_`，因为这个成员被 `mutable` 修饰。

这种设计可以用于访问次数统计、缓存管理等场景。

不建议为了绕过 `const` 的限制而随意使用 `mutable`。它也不会提供线程同步能力。
## **mutable 在 Lambda 表达式中的用法**

C++11 中，`mutable` 还可以用于 Lambda 表达式。

默认情况下，Lambda 按值捕获的变量不能被修改：

```
int x = 10;

auto f = [x]() {
    x++;  // 错误
};
```

加上 `mutable` 后：

```
int x = 10;

auto f = [x]() mutable {
    x++;
    cout << x << endl;
};

f();
f();
cout << x << endl;
```

输出：

```
11
12
10
```

注意：这里修改的是 Lambda 内部保存的 `x` 的副本，而不是外部的 `x`。
## **注意事项**

`mutable` 用于类成员变量时，只能修饰非静态、非 const、非引用的数据成员。

```
class A {
    mutable int a;         // 正确
    mutable static int b;  // 错误
    mutable const int c;   // 错误
    mutable int& d;        // 错误
};
```
## **总结**

| 使用场景         | mutable 的作用       |
| ------------ | ----------------- |
| `const` 成员函数 | 允许修改 mutable 成员变量 |
| `const` 对象   | 允许修改 mutable 成员变量 |
| Lambda 表达式   | 允许修改按值捕获的变量副本     |

**记忆口诀：const 限制修改，mutable 局部解除限制。**




