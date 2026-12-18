`typedef` 是 C 语言中的一个关键字，作用是**给已有的数据类型起一个新的名字（类型别名）**
它不会创建新的数据类型，也不会定义变量
## **基本用法**

语法：

```
typedef 原有类型 新类型名;
```

例如：

```
typedef int INT;
```

相当于给 `int` 起了一个别名 `INT`。

```
int a = 10;
INT b = 20;
```

这里的 `a` 和 `b` 都是 `int` 类型的变量。

再比如：

```
typedef unsigned long long ULL;

ULL num = 100;
```

这样就不用每次都写很长的类型名了。

## **给指针类型起别名**

```
typedef int *IntPtr;
```

表示 `IntPtr` 是 `int *` 类型的别名。

所以下面两种写法等价：

```
int *p;
IntPtr p;
```

这里还有一个值得注意的地方：

```
int *a, b;    // a 是指针，b 是 int 变量
IntPtr c, d;  // c 和 d 都是指针
```

因为 `IntPtr` 代表的是完整的 `int *` 类型。
## **给结构体起别名**

假设我们定义一个结构体：

```
struct Student {
    char name[20];
    int age;
};
```

定义变量时，需要这样写：

```
struct Student s1;
struct Student s2;
```

使用 `typedef`：

```
typedef struct Student {
    char name[20];
    int age;
} Student;
```

之后就可以直接写：

```
Student s1;
Student s2;
```

不用再写 `struct` 关键字了。
## **给函数指针起别名**

回到刚才的函数指针：

```
int (*p)(int, int);
```

如果想要定义多个相同类型的函数指针，就需要重复写：

```
int (*p1)(int, int);
int (*p2)(int, int);
int (*p3)(int, int);
```

我们可以使用 `typedef` 简化。
![[Pasted image 20261218124831.png]]
## **typedef 和 define 的区别**

```
typedef int *Ptr;
#define PTR int *
```

两者看起来都是起别名，但是实际效果不同。

```
Ptr a, b;  // a、b 都是 int 指针

PTR c, d;  // c 是 int 指针，d 是 int 变量
```

`typedef` **是给整个类型起名字，而** `#define` **只是替换文字**
PTR c, d; 相当于int * c,d
即int * c
int d

- `typedef` 是类型别名，由编译器处理。
    
- `#define` 是宏定义，本质上进行预处理阶段的文本替换。



