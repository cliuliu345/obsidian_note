---
复习日期: 2026-12-26
首次学习日期: 2026-12-25
最近学习日期: 2026-12-25
---
`emplace_back()` 是 C++11 引入的一个成员函数，常用于 `std::vector`、`std::deque`、`std::list` 等容器，用于**在容器尾部直接构造一个元素**。

## **1. 基本用法**

```
#include <iostream>
#include <vector>
using namespace std;

int main() {
    vector<int> v;

    v.emplace_back(10);
    v.emplace_back(20);
    v.emplace_back(30);

    for (int x : v) {
        cout << x << " ";
    }
}
```

输出：

```
10 20 30
```

对于 `int` 这样的基本数据类型，`emplace_back()` 和 `push_back()` 基本没有区别。

## **2. 与 push_back 的区别**

假设有一个学生类：

```
struct Student {
    string name;
    int age;

    Student(string n, int a) : name(n), age(a) {}
};

vector<Student> v;

v.push_back(Student("Tom", 18));
v.emplace_back("Tom", 18);
```

两种写法的区别在于对象的构造过程。
![[Pasted image 20261225162927.png]]
`emplace_back()` 可以省去临时对象的构造和额外的移动操作。

**记忆技巧：已经有对象，就用** `push_back`**；需要根据参数创建新对象，就可以用** `emplace_back`**。**

`push_back` 和 `emplace_back` 的设计目的不同。

- `push_back`：把一个已经存在的对象放入容器。
    
- `emplace_back`：利用给定的参数，在容器内部直接构造对象。

## **1. 已经有对象的情况**

```
vector<string> v;
string s = "hello";

v.push_back(s);
v.emplace_back(s);
```

这两种写法都会调用 `string` 的拷贝构造函数，将 `s` 拷贝到容器中。

如果使用 `std::move`：

```
v.push_back(std::move(s));
v.emplace_back(std::move(s));
```

两种写法都会调用 `string` 的移动构造函数。

所以在这些情况下，`emplace_back` 没有额外的性能优势，而 `push_back` 语义更加明确。

## **2. 需要创建新对象的情况**

```
vector<pair<int, int>> v;

v.push_back(pair<int, int>(1, 2));
v.emplace_back(1, 2);
```

两者的执行过程不同：
![[Pasted image 20261225163201.png]]
## **4. 应该怎么选择？**

| 场景         | 推荐写法                          |
| ---------- | ----------------------------- |
| 已有对象 `obj` | `v.push_back(obj)`            |
| 移动已有对象     | `v.push_back(std::move(obj))` |
| 根据参数创建对象   | `v.emplace_back(a, b)`        |
| 插入基本类型     | 两者均可                          |


