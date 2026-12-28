我们用同样的功能，分别使用**普通指针**和 **vector** 实现一个动态数组类，你就能直观地看出区别。

## **1. 内存分配**

普通指针：

```
class Buffer {
private:
    int* data_;
    std::size_t size_;

public:
    Buffer(std::size_t size)
        : data_(new int[size]{}), size_(size)
    {
    }
};
```

vector：

```
class Buffer {
private:
    std::vector<int> data_;

public:
    Buffer(std::size_t size)
        : data_(size)
    {
    }
};
```

`vector` 帮你完成了内存申请、元素初始化和数组长度记录。

## **2. 内存释放**

普通指针需要手动编写析构函数：

```
~Buffer()
{
    delete[] data_;
}
```

使用 `vector` 则不需要编写任何代码。

因为 `Buffer` 销毁时，`data_` 会自动调用 `vector` 的析构函数。

## **3. 拷贝构造**

普通指针需要手动申请新内存，再逐个复制数据：

```
Buffer(const Buffer& other)
    : data_(new int[other.size_]),
      size_(other.size_)
{
    for (std::size_t i = 0; i < size_; i++) {
        data_[i] = other.data_[i];
    }
}
```

使用 `vector`，不需要手动编写。

编译器生成的拷贝构造函数相当于：

```
Buffer(const Buffer& other)
    : data_(other.data_)
{
}
```

`vector` 自身的拷贝构造函数已经实现了申请内存和逐元素复制的过程。

## **4. 拷贝赋值**

普通指针需要考虑自赋值、新内存申请、数据复制以及旧内存释放：

```
Buffer& operator=(const Buffer& other)
{
    if (this != &other) {
        int* temp = new int[other.size_];

        for (std::size_t i = 0; i < other.size_; i++) {
            temp[i] = other.data_[i];
        }

        delete[] data_;

        data_ = temp;
        size_ = other.size_;
    }

    return *this;
}
```

使用 `vector`，同样不需要手动编写。

编译器生成的拷贝赋值运算符相当于：

```
Buffer& operator=(const Buffer& other)
{
    data_ = other.data_;
    return *this;
}
```

这里直接调用 `vector` 的拷贝赋值运算符。

## **5. 扩容**

普通指针如果需要增加数组长度，还要手动完成：

1. 申请更大的内存。
    
2. 将原来的数据复制到新内存。
    
3. 释放旧内存。
    
4. 更新指针和长度。
    

而使用 `vector`：

```
data_.push_back(100);
```

如果容量不足，`vector` 就会自动扩容。

## **6. 最终代码量对比**
![[Pasted image 20261222130102.png]]


## **7. 即使 vector 存储指针，也有这些优势**

```
vector<int*> v;
```

虽然它不负责释放或深拷贝指针指向的整数，但是它仍然负责：

- 存储指针所需的内存分配。
    
- 存储指针所需的内存释放。
    
- 指针元素的逐个拷贝。
    
- 容器的自动扩容。
    
- 容器长度和容量的维护。
![[Pasted image 20261222130117.png]]
如果再将普通指针替换成智能指针：

```
vector<unique_ptr<int>> v;
```

那么第一层内存由 `vector` 管理，第二层内存由 `unique_ptr` 管理。如果还需要深拷贝所指数据，则额外实现拷贝逻辑即可。

**这就是封装的意义：并不是所有资源都不需要管理了，而是标准库已经替你完成了其中很大一部分管理工作，避免重复编写代码。**











