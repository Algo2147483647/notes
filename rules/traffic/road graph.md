# Road Graph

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

```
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
        "interchange": "interchange_id", // 有字段有关联则该节点可展开为子图, 无关联则不写该字段.
        "position": [0, 0, 0], 
        "radius": 10, // 路口内部转移区域的半径
        "ports": { // 交叉口端口集合
            "ports_id" :{
                "type": "in", // in , out
                "position": [0,0,0], 
                "direction": [1,0,0], // 表示车辆行驶方向，in 朝内、out 朝外。
                "lanes": 2, // crossroads 类型特有
                "edge": "edge_id" // from + ":" + to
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
                "edge": "edge_id" // from + ":" + to
            }
        }
    }
}
```

### Direct

direct 只作为逻辑节点, 用于无交汇边之间的连接, 不需要具体参数. 连接边数量一般是 0, 1,2. 目的是作为车道数变换, 道路衔接等轻量级场景.

支持接入边的 lanes 可以不一样. 在ports之间完成车道变换和道路衔接. 如果存在与其他车道的冲突, 则可往彼此不冲突的方向各自调整. 优先采用相邻开口发生重叠时等量横移，并迭代消除冲突，使用三次贝塞尔曲线完成宽度渐变。

```
      Edge A           Direct           Edge B
────────────────●══════════════●────────────────
              Port A         Port B
```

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

