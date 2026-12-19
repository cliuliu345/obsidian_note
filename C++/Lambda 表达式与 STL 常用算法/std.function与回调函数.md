## **什么是回调函数？**

假设已经设计了一个检测引擎。

每次检测完成后，需要执行以下操作：

- 更新 UI 显示。
    
- 打印检测结果。
    
- 保存日志。
    
- 通知其他模块。

如果让检测引擎内部直接实现这些功能，检测模块就会和其他模块严重耦合。

回调机制可以解决这个问题。
![[Pasted image 20261219155536.png]]
所谓回调，就是：

**我先把一个可调用对象交给你，等某个条件满足或者某项任务完成后，由你来调用它。**

注意，回调不一定是异步的。同步函数调用中同样可以存在回调。
## **std::function 是什么？**

`std::function` 是 C++ 标准库提供的通用可调用对象包装器。

它可以保存具有兼容调用签名的：

- 普通函数。
    
- 函数指针。
    
- 函数对象。
    
- 可以复制的 Lambda 闭包对象，包括有捕获的 Lambda。

需要包含头文件：

```
#include <functional>
```

基本语法：

```
std::function<返回值类型(参数类型列表)> 变量名;
```

例如：

```
std::function<void(int)> callback;
```

含义是声明一个可以保存可调用对象的包装器，调用时接收一个 `int` 参数，返回 `void`。
## **6.3 完整回调示例**

创建 `callback.cpp`：

```
#include <iostream>
#include <functional>

using Callback = std::function<void(bool)>;

void inspect(int score, const Callback& callback)
{
    // 模拟执行检测
    bool ok = score >= 80;

    // 检测结束后执行回调
    if (callback)
    {
        callback(ok);
    }
}

int main()
{
    int ngCount = 0;

    auto onFinished = [&ngCount](bool ok)
    {
        if (ok)
        {
            std::cout << "Inspection OK\n";
        }
        else
        {
            ++ngCount;
            std::cout << "Inspection NG\n";
        }
    };

    inspect(90, onFinished);
    inspect(60, onFinished);
    inspect(70, onFinished);

    std::cout << "NG count: " << ngCount << '\n';

    return 0;
}
```

编译运行：

```
g++ -std=c++17 -Wall -Wextra callback.cpp -o callback
./callback
```

输出：

```
Inspection OK
Inspection NG
Inspection NG
NG count: 2
```

执行过程如下：
![[Pasted image 20261219163248.png]]
检测函数只负责判断产品是否合格，具体如何处理检测结果由调用者决定。
## **std::function 常见错误**

### **错误一：签名不兼容**

```
std::function<void(int)> callback = []()
{
    std::cout << "Hello";
};
```

包装器需要一个能接收 `int` 参数的可调用对象，但这里的 Lambda 不能接收任何参数，因此编译错误。

### **错误二：调用空回调**

```
std::function<void()> callback;

callback();
```

空的 `std::function` 被调用时会抛出 `std::bad_function_call` 异常。

正确写法：

```
if (callback)
{
    callback();
}
```

### **错误三：保存移动捕获 unique_ptr 的 Lambda**

```
auto ptr = std::make_unique<int>(100);

std::function<void()> func =
    [p = std::move(ptr)]()
{
    std::cout << *p;
};
```

在 C++17 中，这通常会编译失败，因为 `std::function` 要求所保存的目标可以复制，而这个 Lambda 持有不可复制的 `unique_ptr`。

如果只是直接使用这个 Lambda，可以写成：

```
auto func = [p = std::move(ptr)]()
{
    std::cout << *p;
};
```

在工程中，`std::function` 的灵活性也可能带来额外的间接调用和内存分配开销。对于 i.MX6ULL 这种计算资源相对有限的平台，需要根据实际场景选择，不能认为它一定比函数指针更好。









