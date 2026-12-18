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
## **实际应用场景**

比如，我们想记录一个成员函数被调用的次数：

```
class Student {
private:
    int score = 90;
    mutable int count = 0;

public:
    int getScore() const {
        count++;
        return score;
    }

    int getCount() const {
        return count;
    }
};

int main() {
    const Student stu;

    stu.getScore();
    stu.getScore();
    stu.getScore();

    cout << stu.getCount() << endl;
}
```

输出：

```
3
```

虽然 `getScore()` 是 `const` 成员函数，但是我们希望在不改变学生成绩的情况下，记录查询次数。

这就是 `mutable` 的典型用途：**允许修改对象的辅助信息，而不改变对象的逻辑状态。**

常见应用包括：

- 记录访问次数
    
- 缓存计算结果
    
- 日志统计
    
- 在 `const` 成员函数中使用互斥锁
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




