## **nlohmann::json 究竟是什么？**

以前学习 OpenCV 时，我们使用：

```
cv::Mat image;
```

其中 `cv::Mat` 是 OpenCV 提供的图像数据管理类型。

类似地，nlohmann/json 提供了一个用于表示和管理 JSON 数据的类型：

```
nlohmann::json
```

例如：

```
nlohmann::json root;
```

这里：

- `nlohmann` 是命名空间。
    
- `json` 是库提供的类型名，实际上是一个类模板特化的类型别名。
    
- `root` 是创建出来的 JSON 对象。
    

你暂时不需要深入研究它的模板实现。

我们只需要理解：**它能够在 C++ 程序中保存 JSON 数据及其层次结构。**