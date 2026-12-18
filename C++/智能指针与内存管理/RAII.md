RAII 全称是 Resource Acquisition Is Initialization，中文叫作**资源获取即初始化**。
# 一、什么叫资源？

资源不仅仅指内存。

| 资源类型 | 获取资源      | 释放资源       |
| ---- | --------- | ---------- |
| 堆内存  | `new`     | `delete`   |
| 文件   | `fopen()` | `fclose()` |
| 互斥锁  | `lock()`  | `unlock()` |
| 摄像头  | 打开摄像头     | 关闭摄像头      |
| 网络连接 | 建立连接      | 关闭连接       |

这些资源都有一个共同特点：**获取之后，使用完毕必须正确释放。**
# 二、不使用 RAII 有什么问题？

假设我们手动管理内存：

```
void run()
{
    int* p = new int(100);

    std::cout << *p << '\n';

    delete p;
}
```

正常执行没有问题。

但是如果中途需要提前返回：

```
void run()
{
    int* p = new int(100);

    if (*p == 100)
    {
        return;  // 提前退出函数
    }

    delete p;   // 没有执行
}
```

这时候就发生了内存泄漏。

如果程序中有很多 `return`，或者发生异常，程序员就很容易忘记释放资源。
# 三、使用 RAII 怎么解决？

把资源交给一个对象管理：

```
void run()
{
    auto p = std::make_unique<int>(100);

    if (*p == 100)
    {
        return;
    }
}
```

即使提前 `return`，`unique_ptr` 对象也会自动析构，释放它管理的内存。
![[Pasted image 20261217142541.png]]
# 四、自己实现一个 RAII 类

其实不需要使用智能指针，你自己也可以编写具有 RAII 特性的类。

```
class MemoryManager
{
private:
    int* p_;

public:
    // 构造函数：获取资源
    explicit MemoryManager(int value)
        : p_(new int(value))
    {
    }

    // 析构函数：释放资源
    ~MemoryManager()
    {
        delete p_;
    }

    // 禁止拷贝，避免重复释放
    MemoryManager(const MemoryManager&) = delete;

    MemoryManager& operator=(const MemoryManager&) = delete;

    int getValue() const
    {
        return *p_;
    }
};
```

使用这个类：

```
void run()
{
    MemoryManager mem(100);

    std::cout << mem.getValue() << '\n';

} // 自动调用析构函数，释放内存
```

涉及的语法：

- `explicit`：禁止隐式转换。
    
- 初始化列表：初始化成员变量。
    
- 构造函数：申请内存。
    
- 析构函数：释放内存。
    
- `= delete`：禁止拷贝，避免重复释放。
    

这就是一个简单的 RAII 类。实际开发中，管理动态内存时通常直接使用标准库提供的智能指针。

# 五、回顾 CameraDevice

之前写的摄像头类：

```
CameraDevice::CameraDevice(const std::string& name)
    : name_(name), opened_(true)
{
    std::cout << "[Camera] Opened: "
              << name_ << '\n';
}

CameraDevice::~CameraDevice()
{
    close();

    std::cout << "[Camera] Destructor called\n";
}
```

其实已经体现了 RAII 思想。

```
void run()
{
    CameraDevice camera("Camera_01");

    camera.capture();

} // 自动析构，调用 close()
```

当然，这里的 `CameraDevice` 只是模拟摄像头，真正的摄像头类需要在构造和析构过程中调用对应的硬件 SDK 接口。
# 六、 lock_guard 也是 RAII

```
std::mutex mtx;

void run()
{
    std::lock_guard<std::mutex> lock(mtx);

    // 操作共享数据

} // 自动解锁
```

它的实现原理可以简化为：

```
class MyLockGuard
{
private:
    std::mutex& mtx_;

public:
    explicit MyLockGuard(std::mutex& mtx)
        : mtx_(mtx)
    {
        mtx_.lock();    // 构造时加锁
    }

    ~MyLockGuard()
    {
        mtx_.unlock();  // 析构时解锁
    }

    MyLockGuard(const MyLockGuard&) = delete;
    MyLockGuard& operator=(const MyLockGuard&) = delete;
};
```

这里获取的资源不是内存，而是**互斥锁的持有权**。

对象析构的时候，自动归还这个持有权。

因此，RAII 并不是只用于管理内存。
# 七、已经学过的 RAII 类型

| 类型                | 管理的资源  | 析构时的行为          |
| ----------------- | ------ | --------------- |
| `std::unique_ptr` | 独占对象   | 销毁所拥有的对象        |
| `std::shared_ptr` | 共享所有权  | 减少强引用计数，为零时销毁对象 |
| `std::weak_ptr`   | 弱引用关系  | 释放弱引用           |
| `std::lock_guard` | 互斥锁持有权 | 自动解锁            |
| `std::fstream`    | 文件资源   | 自动关闭文件          |
| `std::vector`     | 动态存储空间 | 销毁元素并释放存储空间     |
| `CameraDevice`    | 摄像头资源  | 调用 `close()`    |
# 八、RAII 是关键字还是标准库？

都不是。

RAII 是一种**编程设计思想**，利用的是 C++ 本身的构造函数和析构函数机制。

它有三个主要优点：

- 不容易忘记释放资源。
    
- 提前 `return` 时仍然能够释放资源。
    
- 异常导致正常栈展开时，也能自动释放资源。

**一句话：RAII 就是把原本需要程序员手动释放的资源，交给一个对象管理，利用对象自动析构的机制来释放资源。**

