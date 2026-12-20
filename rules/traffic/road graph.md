# Road Graph

[TOC]

In the road network topology, intersections are modeled as nodes, and unidirectional roads are represented as directed edges. Nodes support hierarchical representation, allowing complex interchanges to be modeled as composite nodes that can be expanded into subgraphs containing internal roads and their topological connectivity.

```json
{
  "config": {},
    "nodes": {},
    "edges": []
}
```



## Edge: Road

- 车道数量
- 车道宽度
- 最大坡度
- 最小曲率半径
- 最小净空
- 允许速度范围

```json
{
    "edges": [
        {
          "id": "edges_id",   // 优先采用 from + ":" + to
          "from": "node_id_1",
          "to": "node_id_2",
          "lanes": 2,
          "lane_width": 3.5,
          "speed_range": [0, 16.67],
          "geometry_paths": []
        }
    ]
}
```

Edge 几何路径固定, Edge 的几何路径表示道路中心参考线。edge 距离由路径自动计算给出, 因为已经固定所有直接存在确定值。geometry_paths:

```json
{
  "type": "line",
  "start": [0, 0, 0],
  "end": [50, 0, 0]
}
{
  "type": "bezier",
  "start": [0, 0, 0],
  "control_points": [
    [30, 0, 0],
    [50, 20, 0]
  ],
  "end": [50, 50, 0]
}
{
  "type": "arc",
  "start": [0, 0, 0],
  "end": [50, 50, 0],
  "center": [0, 50, 0],
  "clockwise": false
}
```





config: 默认值,

```json
{
      "max_gradient": 0.05, // 高差与水平距离之比 tan \theta
      "minx_radius_of_curvature":250,
      "min_vertical_clearance": 5,
}
```



## Node

```json
"nodes": {
    "crossroads_1": { 
        "type": "crossroads" // crossroads, interchange, direct
        "position": [0, 0, 0], 
        "radius": 10, // 路口内部转移区域的半径 // crossroads 类型特有
        "ports": { // 交叉口端口集合
            "ports_id" :{
                "type": "in", // in , out
                "position": [0,0,0], 
                "direction": [1,0,0], // 表示车辆行驶方向，in 朝内、out 朝外。
                "lanes": 2, // crossroads 类型特有
                "edge": "edge_id"
            }
        },
        "transition_matrix": [
			{"from": "ports_id_1", "to": "ports_id_2", "value": 0.2}
        ]
    },
    "crossroads_1": { 
        "type": "interchange" // crossroads, interchange, direct
        "interchange": "interchange_id", // 有字段有关联则该节点可展开为子图, 无关联则不写该字段.
        "position": [0, 0, 0], 
        "ports": { // 交叉口端口集合
            "ports_id" :{
                "type": "in", // in , out
                "position": [0,0,0], 
                "direction": [1,0,0], // 表示车辆行驶方向，in 朝内、out 朝外。
                "edge": "edge_id"
            }
        },
        "transition_matrix": [
			{"from": "ports_id_1", "to": "ports_id_2", "value": 0.2}
        ]
    },
	"node_id_1": { 
        "type": "direct",
        "ports": { 
            "ports_id" :{
                "type": "in", // in , out
                "position": [0,0,0], 
                "direction": [1,0,0], // 表示车辆行驶方向，in 朝内、out 朝外。
                "edge": "edge_id"
            }
        },
        "transition_matrix": [ // direct 多对一, 一对多时存在字段
			{"from": "ports_id_1", "to": "ports_id_2", "value": 0.2} // value 和为 1
        ]
    }
}
```

### Transition Matrix

Transition Matrix 本质是先验的特征数据, 通过将现实中的各种影响, 总结成一组特征值, 给抽象的道路进行自己生成. 从而实现现实和抽象设计之间的解耦.

- ports.edge  用来约束 edge 的接入位置. 并给 Transition Matrix 提供索引指示.

### Direct

Direct 用于具有无交汇的车道连续性的道路衔接、车道数量变换、道路分流及汇流。支持一进一出、一进多出、多进一出，以及道路起终点。

支持接入边的 lanes 可以不一样. 在ports之间完成车道变换和道路衔接. 如果存在与其他车道的冲突, 则可往彼此不冲突的方向各自调整. 优先采用相邻开口发生重叠时等量横移，并迭代消除冲突，使用三次贝塞尔曲线完成宽度渐变。

```
      Edge A           Direct           Edge B
────────────────●══════════════●────────────────
              Port A         Port B
```

#### 转移车道分配

空间排序。以单端口侧的端口位置为原点，朝向多端口侧的行驶轴向为基准，计算各端口的相对方位角，沿车辆行驶方向从左到右排序。各端口内部的车道同样从左到右排列。

车道分配. 在保持车道顺序的前提下，允许相邻方向共用车道, 按照 transition_matrix  求解车道对应关系. 根据多端口侧各端口的流量比例，按照空间顺序连续分配单端口侧的车道。

- 车道充足时，各端口保底分配一条车道，剩余车道按流量比例分配。
- 车道不足时，将相邻端口划分为连续分组，每组共用一条车道，使各组的流量之和尽量均衡。

#### 几何生成

根据车道对应关系，在内部完成车道增减及分合，采用三次贝塞尔曲线实现道路衔接与宽度渐变，保持路面连续，避免车道交叉。采用直接求解相邻分支的分岔点。

确定三条边界. 以一进两出为例。

```
                           ╭──────── B 左缘
                          ╱
A 左缘 ──────────────────╯

A 分隔线 ──────────── P ──────────── B 右缘
                      ╲
                       ╰─────────── C 左缘

A 右缘 ─────────────────╮
                         ╰───────── C 右缘
```

根据车道分配关系，可以确定：

- A 的车道分隔线起点及方向。
- B 的右侧边界端点及方向。
- C 的左侧边界端点及方向。

三条边界在分岔点 P 相接。求解分岔点. 将 B 右缘、C 左缘沿各自方向反向延伸，两条射线的交点可以作为分岔点的初始估计。进一步将 P 的位置及切向作为未知变量，分别构造三段贝塞尔曲线：

- A → P
- P → B
- P → C

以三段曲线的总弯曲能量最小为优化目标：$\min \sum_{i=1}^{3}\int_{\gamma_i}\kappa_i(s)^2\,ds$

约束条件：

- 固定端口位置和方向。
- 三条曲线在 P 处位置、切向连续。
- 道路宽度连续。
- 车道边界不交叉。
- 满足曲率半径及坡度约束。

贝塞尔控制柄长度同样作为优化变量。多分支情况. 对于 N 个有序分支，存在 N−1 个相邻分岔点，联合求解各分岔点的位置和切向。各分岔点可以处于不同纵向位置。 **需要注意，端口位置和方向本身不足以唯一确定分岔点。** 但增加最小弯曲能量这一几何优化目标后，就可以求解自然的分岔位置，取消预设中间断面比例和固定控制柄长度。

### Crossroads

Crossroads 是交通图中的一个节点，代表入口交汇处，也就是多条道路汇合/分岔的交叉口。交叉口内部完成从“驶入边”到“驶出边”的转移。

- 驶入边：车辆从这些边进入交叉口；
- 驶出边：车辆从交叉口驶向这些边；
- port 的几何位置和方向给出. edge 的几何路径终点到 ports. 但不给出车道在转移区域边界上的落点, 优先采用各车道中心线与半径圆的交点.
- ports.lanes 表示适配完成后、靠近路口内部转移区域一侧的车道数量。
- ports.lanes 和 edge.lanes 可以不一样.  在接口 ports ~ 路口内部转移区域 radius 完成切换. ports.lanes 和 edge.lanes 的拓宽, 采用 ports , edge 中心对齐的形式. 如果存在与其他车道的冲突, 则可往彼此不冲突的方向各自调整. 优先采用相邻开口发生重叠时等量横移，并迭代消除冲突，使用三次贝塞尔曲线完成宽度渐变。
- 环形拓扑距离按照实际方位将驶入方向插入出口环中计算距离，零流量出口也参与拓扑计数。

```
       Edge          车道适配          内部转移
──────────────●════════════════│──────────── O
             Port            radius        Center
```



#### 流量转移矩阵

流量转移矩阵用来定量描述每对驶入边到驶出边之间转移的流量比例. 流量转移矩阵基于预期和实际的交通流量进行评估和设计, 用于计算各出口方向的需求, 避免交通拥堵,  决定车道如何分配给不同转向, 红绿灯各相位的绿时分配.

#### 转移车道分配

车道分配解决“空间分工”. 驶入车道按出口方向进行分工，分配依据包括出口顺序、车道数量和拓扑距离。

- 驶入车道的对应顺序应与驶出边按方位角从左到右排列所形成的角序保持一致。
- 车道充足时：保底 + 按流量分余量：各出口先保底 1 条；剩余车道按流量比例分配；流量余数相同或接近时，才用环形拓扑距离远的出口优先。(这里拓扑距离是指在交叉口出口按环形顺序排列后，出口之间的“间隔数/跳数”)
- 采用动态规划，将有序出口划分为连续分组，最小化各组流量之和的平方和，再考虑大流量出口和远距离出口的独立性。(TODO: 可思考)
- 车道不足：相邻出口按流量合并；优先合并低流量相邻出口，使各车道需求尽量均衡；高流量出口和环形距离远的出口优先保持独立。
- 驶出车道通用, 不专有化. 

#### 转移相位分配: 红绿灯

红绿灯相位解决“时间分配”。转移相位: 一个信号灯相位期间, 允许哪些“驶入边 → 驶出边”的转移通行。

- 根据冲突关系把转移分到不同相位；
- 同一共用车道服务的多个出口可以允许在同一相位同时放行. 
- 各相位绿灯时长按该相位覆盖的流量比例分配：

## Subgraph: Interchanges

Interchanges 继承所归属的 nodes  的属性 ports, position, transition_matrix, 对 Interchanges 很重要. 

```
"interchanges": {
    "interchanges_1": { 
        "nodes": {}, // 包含 nodes 的 ports 
        "edges": []
    },
}
```

- interchanges.nodes, interchanges.edges 的几何坐标, 都是相对于 nodes . position 为原点的相对坐标.
- interchanges.nodes 包含 ports 作为 direct 类型节点, ID 一致, 作为整个子图的对外端口. 外部边不包含在  interchanges.edges. 因为 ports 已经记录.
- 父节点的 transition_matrix 代表整个立交的出行需求, 作为推荐和优先实现, 无法实现时不严格强求, 作为接近的目标.

| 父节点 Port | Direct 外侧 Port | Direct 内侧 Port |
| ----------- | ---------------- | ---------------- |
| in          | in，继承         | out，子图定义    |
| out         | out，继承        | in，子图定义     |



```
             父节点 Port
                  ↓
                  ┌─── Direct: W.in ───┐
外部 Edge ────────●════════════════════●────── 内部 Edge
                  A                    B
                  └──── 车道适配 ──────┘
```



## 路径规划

交给交通图进行计算. 对于地图上随机一对起终点. 首先两者找到欧式距离最近的路面作为 "上路", 然后通过 A* 算法和交通图完成最优路径搜索. 以 Port 为顶点，道路及节点内部转移为有向边，采用三维几何长度作为边权。

上路: 计算起终点到各道路路面的最短欧氏距离, 确定最近路面后，投影至对应 Road 的中心线，得到上路点. 距离计算包括去路面这段的距离.

上路点距离计算: 将起终点投影至 Road 中心线，得到投影点 \(P\)。沿道路行驶方向，以中心线起点为基准，计算投影点对应的累计弧长 \(s\)。弧长（Arc Length）是沿任意曲线测量的长度，适用于直线、圆弧、贝塞尔曲线以及它们组成的分段路径。对于包含多个 `geometry_paths` 的道路，累计弧长为投影点所在路径段之前所有路径段的长度之和，加上当前路径段起点至投影点的三维弧长。

```
道路起点 ────────── P ────────────── 道路终点
             s              L - s
```



距离计算: 

- Road：道路三维中心线几何长度, 几何路径固定, 这个长度是确定值。
- 节点:
  - Direct: 允许转移的 Port 之间的内部衔接曲线长度。
  - Crossroads：根据 transition_matrix 确定允许的转向，权重为内部转移路径长度。
  - Interchanges：展开子图，共用父节点边界 Port，参与统一寻路。

A* 搜索. 根据上路点在 Road 中的位置及行驶方向，计算起点至道路末端、道路起端至终点的剩余距离，参与路径搜索。评价函数为：\[ f(n)=g(n)+h(n) \]

- \(g(n)\) 为起点到当前 Port 的累计行驶距离。
- \(h(n)\) 为当前 Port 到终点的三维欧氏距离。

选取总行驶距离最短的路径。起终点位于同一条有向道路时，若行驶方向允许，则直接计算两点之间的道路长度，否则参与正常路径搜索。

