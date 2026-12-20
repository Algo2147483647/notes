# Track Graph

## Edge: Track

将每条轨道独立建模，因为每条轨道都有独立的几何路径、道岔连接关系和占用状态。

- geometry_paths 完全继承 Road Graph。
- 轨道长度由三维几何路径计算。

```json
{
    "id": "track_001",
    "from": "A.E",
    "to": "B.W",
    "geometry_paths": []
}
```

## Node

### Switch

```json
{
    "type": "switch", // Switch, Station
    "position": [0, 0, 0],
    "connections": [
        {"from": "edge_1", "to": "edge_1"},
        {"from": "edge_1", "to": "edge_3"}
    ]
}
```

### Station: **Subgraph** 

```json
{
    "nodes": {
        "node_1": {
            "type": "station", // Switch, Station
            "station": "station_001"
            "position": [0, 0, 0],
            "ports": {
                "A": {
                    "position": [-20, 0, 0],
                    "direction": [1, 0, 0]
                },
                "B": {
                    "position": [20, 0, 0],
                    "direction": [1, 0, 0]
                },
                "C": {
                    "position": [20, -5, 0],
                    "direction": [0.98, -0.2, 0]
                }
            },
            "connections": [
                {"from": "A", "to": "B" },
                {"from": "A", "to": "C"}
            ]
        }
    }
    "subgraphs": {
        "station_001": {
            "nodes": {},
            "edges": []
        }
    },
    {
        "platforms": {
            "P1": {
                "faces": [
                    {
                        "id": "P1_A",
                        "track": "track_01",
                        "side": "right",
                        "range": [20, 160],
                        "stop_position": 150
                    },
                    {
                        "id": "P1_B",
                        "track": "track_02",
                        "side": "left",
                        "range": [20, 160],
                        "stop_position": 150
                    }
                ]
            }
        }
    }
}
```

