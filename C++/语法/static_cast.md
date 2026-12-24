---
复习日期: 2026-12-26
首次学习日期: 2026-12-25
最近学习日期: 2026-12-25
---
`static_cast` 是 C++ 中的一种**显式类型转换运算符**，用于将一种数据类型转换为另一种数据类型，主要在编译时进行类型合法性检查。
## **1. 基本语法**

```
static_cast<目标类型>(需要转换的表达式)
```

例如：

```
double a = 3.14;
int b = static_cast<int>(a);

cout << b;  // 输出 3
```

这里将 `double` 类型转换成了 `int` 类型，小数部分被直接截去。
## **2. 常见用途**

### **① 基本数据类型转换**

```
int a = 5;
int b = 2;

double c = a / b;
double d = static_cast<double>(a) / b;

cout << c;  // 2
cout << d;  // 2.5
```

因为 `a` 和 `b` 都是整数，直接相除会进行整数除法。通过 `static_cast<double>` 将 `a` 转换为浮点数，就可以进行浮点数除法。
### **② 字符与整数之间的转换**

```
char ch = 'A';
int num = static_cast<int>(ch);

cout << num;  // ASCII 编码下输出 65
```
### **③ 父类与子类指针之间的转换**

```
class Base {};
class Derived : public Base {};

Derived d;
Base* p = static_cast<Base*>(&d);
```

也可以在满足条件时进行向下转换，但 `static_cast` 不会在运行时检查对象的实际类型，需要注意安全性。
## **3. 与传统强制类型转换的区别**

```
double a = 3.14;

int b = (int)a;              // C 风格类型转换
int c = static_cast<int>(a); // C++ 风格类型转换
```

两者在这个例子中的结果相同，但 `static_cast` 的优点是：

- 转换意图更加明确。
    
- 编译器能够检查部分不合法的类型转换。
    
- 更容易阅读和维护代码。
## **4. C++ 中四种类型转换运算符**

| 运算符                | 主要用途                     |
| ------------------ | ------------------------ |
| `static_cast`      | 常规类型转换                   |
| `dynamic_cast`     | 支持运行时类型检查的多态类型转换         |
| `const_cast`       | 修改 `const`、`volatile` 限定 |
| `reinterpret_cast` | 底层类型重新解释                 |

**简单记忆：** `static_cast<int>(x)` 就是告诉编译器：“请把 `x` 转换成 `int` 类型。” 它比传统的 `(int)x` 更明确，但并不意味着所有转换都是安全的。























