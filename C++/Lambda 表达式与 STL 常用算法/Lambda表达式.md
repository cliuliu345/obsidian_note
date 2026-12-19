## 为什么需要lambda表达式

先不讲 Lambda 的语法，而是从它到底解决了什么问题开始。
## **假设不使用 Lambda**

现在有三个质检需求。

**需求1：统计不合格产品数量。**

```c
int count = 0;

for (const auto& record : records)
{
    if (!record.ok)
    {
        count++;
    }
}
```

**需求2：统计检测耗时超过 200ms 的产品数量。**

```c
int count = 0;

for (const auto& record : records)
{
    if (record.duration > 200)
    {
        count++;
    }
}
```

**需求3：统计型号为 A01 的产品数量。**

```c
int count = 0;

for (const auto& record : records)
{
    if (record.product == "A01")
    {
        count++;
    }
}
```

你仔细观察这三段代码，会发现只有一个地方发生了变化：**if 里面的判断条件。**

int count = 0;  

for (const auto& record : records){

　if (

==🟡不同的判断条件==

)

　{count++;}}

黄色部分是变化的业务逻辑，其余部分都是重复的统计逻辑。

那么，我们能不能将不变的部分封装起来，只把变化的部分传进去呢？
## **从传递数据到传递行为**

以前我们学习普通函数时，可以通过参数传递数据。

```
int add(int a, int b)
{
    return a + b;
}
```

调用函数：

```
add(10, 20);
```

这里传递的是两个整数。

但是对于质检系统中的统计功能，我们希望传递的不是一个整数，而是一个**判断规则**。

例如：

- 帮我统计产品，但判断规则是“不合格”。
    
- 帮我统计产品，但判断规则是“耗时超过 200ms”。
    
- 帮我统计产品，但判断规则是“型号为 A01”。

Lambda 就可以用来表达并传递这样的规则。
## **C++ 已经帮我们写好了统计函数**

C++ 标准库中的 `std::count_if` 就是一个通用的条件统计函数。

它接受三个参数：

- 从哪里开始统计。
    
- 到哪里结束统计。
    
- 按照什么规则统计。

第三个参数就可以使用 Lambda。

```
int count = std::count_if(
    records.begin(),
    records.end(),
    [](const InspectionRecord& record)
    {
        return !record.ok;
    }
);
```

**std::count_if**

负责遍历、判断和累加数量

records.begin()

起始位置

records.end()

结束位置

Lambda

判断规则

其中：

```
[](const InspectionRecord& record)
{
    return !record.ok;
}
```

可以暂时把它理解为一个没有名字的小函数。

`count_if` 每遍历到一条记录，就调用一次这个小函数。如果返回 `true`，就将统计数量加一。

切换不同的 Lambda 判断规则
统计不合格产品
```c
[](const InspectionRecord& record)  
{  
	return !record.ok;  
}
```
统计耗时超过 200ms 的产品
```c
[](const InspectionRecord& record)  
{  
	return record.duration > 200; 
}
```
统计 A01 型号产品
```c
[](const InspectionRecord& record)  
{  
	return record.product == "A01"; 
}
```
切换需求时，遍历统计的过程完全不需要改变，只需要更换 Lambda 表达式即可。

这就是**将通用算法与具体业务逻辑分离**。[[开发原则#通用算法与具体业务逻辑分离]]
## **那我为什么不直接定义一个普通函数呢？**

当然可以！

例如，先定义一个普通函数：

```
bool isNG(const InspectionRecord& record)
{
    return !record.ok;
}
```

然后把这个函数传给 `count_if`：

```
int count = std::count_if(
    records.begin(),
    records.end(),
    isNG
);
```

这与前面的 Lambda 写法，在这里实现的功能是一样的。

但是，如果这个判断规则只使用一次，我们就没有必要专门为它定义一个有名字的函数，可以直接在需要使用的地方编写 Lambda。

另外，Lambda 还可以通过[[#捕获机制作用]]直接使用外部的局部变量(接下来马上说其作用)，这也是它相比普通函数非常实用的一个特点。

## **总结三种方式的区别**

| 方式             | 特点              |
| -------------- | --------------- |
| `for` + `if`   | 自己编写遍历过程和判断规则   |
| 标准库算法 + 普通函数   | 使用现成算法，单独定义判断函数 |
| 标准库算法 + Lambda | 使用现成算法，就地编写判断规则 |

**Lambda 并不是为了实现以前无法实现的功能，而是为了更加方便地定义和传递行为。**

一句话：

以前我们给函数传递的是**数据**，现在我们也可以借助 Lambda 给函数传递一段**待执行的逻辑**。

## 捕获机制作用

lambda 的捕获机制最大的作用是：**让一个函数不仅能够接收参数，还能够记住它所在环境中的变量。**

假设你想从一个数组中筛选出大于 `limit` 的元素。

```
int limit = 5;
vector<int> nums = {2, 4, 6, 8, 10};
```

### **1. 使用普通函数**

```
bool check(int x) {
    return x > limit;  // 报错，无法访问外部的局部变量
}
```

普通函数无法直接访问另一个函数内部的局部变量。

你当然可以增加一个参数：

```
bool check(int x, int limit) {
    return x > limit;
}
```

但是，假如你使用 STL 中的 `count_if`：

```
count_if(nums.begin(), nums.end(), check);
```

`count_if` 每次只会给 `check` 传入一个元素，并不会传入 `limit`，因此这样也不行。

### **2. 使用 Lambda 捕获**

```
int count = count_if(nums.begin(), nums.end(),
    [limit](int x) {
        return x > limit;
    }
);
```

其中 `[limit]` 就是捕获，让 Lambda 自己记住 `limit` 的值。
### **3. 本质上的区别**

- **参数** `()`：由调用函数的人提供的数据。
    
- **捕获** `[]`：从定义函数时所在的环境中获取的数据。
    

所以，捕获机制特别适合需要把函数传递给其他函数，但又需要使用自己当前的局部变量的场景。

它并不是让 C++ 实现原来无法实现的功能，而是让原本需要额外编写类、函数对象等代码才能实现的功能，变得更加简单、自然。
# **Lambda 基本语法**

## **完整语法**

今天主要使用如下形式：

```
[捕获列表](参数列表) mutable -> 返回值类型
{
    函数体
}
```
![[Pasted image 20261219141806.png]]


`mutable`、返回值类型等部分均可根据需要省略。

例如：

```
auto add = [](int a, int b) -> int
{
    return a + b;
};
```

也可以简化为：

```
auto add = [](int a, int b)
{
    return a + b;
};
```

编译器可以自动推导返回值类型。






















