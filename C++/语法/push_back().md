---
复习日期: 2026-12-22
最近学习日期: 2026-12-21
---
C++ 中 `vector` 的成员函数，用于**在容器末尾添加一个新元素**。
```
vector<int> vec = {1, 2, 3};

vec.push_back(4);
vec.push_back(5);
```
![[Pasted image 20261221162250.png]]
## **和左值、右值有关**

因为 `push_back` 有两个重载版本：

```
void push_back(const T& value);  // 拷贝
void push_back(T&& value);       // 移动
```

例如：

```
vector<string> vec;
string s = "Hello World";

vec.push_back(s);             // 拷贝构造新元素
vec.push_back(std::move(s));  // 移动构造新元素
```

两种方式都是向 `vector` 末尾添加一个元素，只是构造新元素的方式不同。

`push_back` **决定做什么（添加元素），左值和右值决定怎么做（拷贝还是移动）。**

如果是移动构造

```
vector<string> vec;
string s(10000, 'a');

vec.push_back(std::move(s));
```

移动后：

- `vec[0]`：获得原来 `s` 的字符串内容。
    
- `s`：对象仍然存在，通常变为空字符串，但标准不保证一定为空。

你仍然可以重新使用 `s`：

```
s = "Hello";  // 合法
```

因此，**移动语义转移的是资源的所有权，而不是对象本身。**







