import torch
import torch.nn as nn


class StaticGestureMLP(nn.Module):
    """Multi-Layer Perceptron for 83-dim normalized hand landmark feature vectors."""

    def __init__(self, input_dim: int = 83, num_classes: int = 8):
        super().__init__()
        self.net = nn.Sequential(
            nn.Linear(input_dim, 128),
            nn.ReLU(),
            nn.Dropout(0.15),
            nn.Linear(128, 64),
            nn.ReLU(),
            nn.Linear(64, num_classes),
        )

    def forward(self, x: torch.Tensor) -> torch.Tensor:
        return self.net(x)


class DynamicGestureLSTM(nn.Module):
    """LSTM sequence classifier for temporal hand trajectory features (seq_len, 4)."""

    def __init__(self, input_dim: int = 4, hidden_dim: int = 64, num_classes: int = 6):
        super().__init__()
        self.lstm = nn.LSTM(
            input_size=input_dim,
            hidden_size=hidden_dim,
            num_layers=2,
            batch_first=True,
            dropout=0.15,
        )
        self.head = nn.Sequential(
            nn.Linear(hidden_dim, 32),
            nn.ReLU(),
            nn.Linear(32, num_classes),
        )

    def forward(self, x: torch.Tensor) -> torch.Tensor:
        out, _ = self.lstm(x)
        last_hidden = out[:, -1, :]
        return self.head(last_hidden)
