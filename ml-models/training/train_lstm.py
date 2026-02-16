"""
LSTM Model Training for Disaster Prediction
Recurrent neural network for temporal sequence modeling

Design Rationale:
- LSTM captures long-term temporal dependencies in time-series
- Bidirectional architecture learns from past and future context
- Attention mechanism focuses on important time steps
- Dropout prevents overfitting on sequential data
"""

import numpy as np
import pandas as pd
import torch
import torch.nn as nn
import torch.optim as optim
from torch.utils.data import Dataset, DataLoader
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import StandardScaler
from sklearn.metrics import roc_auc_score
import logging
from typing import Dict, Tuple
from pathlib import Path

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


class TimeSeriesDataset(Dataset):
    """
    PyTorch Dataset for time-series sequences
    """
    
    def __init__(self, sequences: np.ndarray, labels: np.ndarray):
        self.sequences = torch.FloatTensor(sequences)
        self.labels = torch.FloatTensor(labels)
    
    def __len__(self):
        return len(self.sequences)
    
    def __getitem__(self, idx):
        return self.sequences[idx], self.labels[idx]


class LSTMModel(nn.Module):
    """
    Bidirectional LSTM with Attention for disaster prediction
    
    Architecture:
    1. Bidirectional LSTM layers
    2. Attention mechanism
    3. Fully connected layers
    4. Dropout for regularization
    5. Sigmoid output for probability
    """
    
    def __init__(
        self,
        input_size: int,
        hidden_size: int = 128,
        num_layers: int = 2,
        dropout: float = 0.3,
        bidirectional: bool = True
    ):
        super(LSTMModel, self).__init__()
        
        self.hidden_size = hidden_size
        self.num_layers = num_layers
        self.bidirectional = bidirectional
        
        # Bidirectional LSTM
        self.lstm = nn.LSTM(
            input_size=input_size,
            hidden_size=hidden_size,
            num_layers=num_layers,
            batch_first=True,
            dropout=dropout if num_layers > 1 else 0,
            bidirectional=bidirectional
        )
        
        # Attention mechanism
        lstm_output_size = hidden_size * 2 if bidirectional else hidden_size
        self.attention = nn.Linear(lstm_output_size, 1)
        
        # Fully connected layers
        self.fc1 = nn.Linear(lstm_output_size, 64)
        self.fc2 = nn.Linear(64, 32)
        self.fc3 = nn.Linear(32, 1)
        
        # Dropout
        self.dropout = nn.Dropout(dropout)
        
        # Activation
        self.relu = nn.ReLU()
        self.sigmoid = nn.Sigmoid()
    
    def forward(self, x):
        # LSTM forward pass
        lstm_out, _ = self.lstm(x)  # (batch, seq_len, hidden_size*2)
        
        # Attention mechanism
        attention_weights = torch.softmax(self.attention(lstm_out), dim=1)  # (batch, seq_len, 1)
        context_vector = torch.sum(attention_weights * lstm_out, dim=1)  # (batch, hidden_size*2)
        
        # Fully connected layers
        out = self.dropout(self.relu(self.fc1(context_vector)))
        out = self.dropout(self.relu(self.fc2(out)))
        out = self.sigmoid(self.fc3(out))
        
        return out.squeeze()


class LSTMTrainer:
    """
    LSTM model trainer with early stopping and learning rate scheduling
    """
    
    def __init__(self, config: Dict = None):
        self.config = config or self._default_config()
        self.model = None
        self.scaler = StandardScaler()
        self.device = torch.device('cuda' if torch.cuda.is_available() else 'cpu')
        
    def _default_config(self) -> Dict:
        """Default training configuration"""
        return {
            'sequence_length': 24,  # 24 hours lookback
            'hidden_size': 128,
            'num_layers': 2,
            'dropout': 0.3,
            'bidirectional': True,
            'learning_rate': 0.001,
            'batch_size': 64,
            'epochs': 100,
            'early_stopping_patience': 10,
            'random_state': 42
        }
    
    def prepare_sequences(
        self,
        df: pd.DataFrame,
        feature_cols: list,
        target_col: str
    ) -> Tuple[np.ndarray, np.ndarray]:
        """
        Convert time-series data into sequences
        
        Args:
            df: DataFrame with time-series data
            feature_cols: List of feature column names
            target_col: Target column name
            
        Returns:
            Tuple of (sequences, labels)
        """
        seq_length = self.config['sequence_length']
        
        # Sort by time
        df = df.sort_values('time').reset_index(drop=True)
        
        # Extract features and target
        features = df[feature_cols].values
        target = df[target_col].values
        
        # Normalize features
        features_scaled = self.scaler.fit_transform(features)
        
        # Create sequences
        sequences = []
        labels = []
        
        for i in range(len(features_scaled) - seq_length):
            seq = features_scaled[i:i+seq_length]
            label = target[i+seq_length]
            
            sequences.append(seq)
            labels.append(label)
        
        return np.array(sequences), np.array(labels)
    
    def train(
        self,
        X_train_seq: np.ndarray,
        y_train: np.ndarray,
        X_val_seq: np.ndarray,
        y_val: np.ndarray
    ) -> nn.Module:
        """
        Train LSTM model
        
        Args:
            X_train_seq: Training sequences (samples, seq_len, features)
            y_train: Training labels
            X_val_seq: Validation sequences
            y_val: Validation labels
            
        Returns:
            Trained model
        """
        logger.info("Starting LSTM training...")
        logger.info(f"Device: {self.device}")
        
        # Create datasets
        train_dataset = TimeSeriesDataset(X_train_seq, y_train)
        val_dataset = TimeSeriesDataset(X_val_seq, y_val)
        
        train_loader = DataLoader(
            train_dataset,
            batch_size=self.config['batch_size'],
            shuffle=True
        )
        val_loader = DataLoader(
            val_dataset,
            batch_size=self.config['batch_size'],
            shuffle=False
        )
        
        # Initialize model
        input_size = X_train_seq.shape[2]  # Number of features
        self.model = LSTMModel(
            input_size=input_size,
            hidden_size=self.config['hidden_size'],
            num_layers=self.config['num_layers'],
            dropout=self.config['dropout'],
            bidirectional=self.config['bidirectional']
        ).to(self.device)
        
        # Loss and optimizer
        criterion = nn.BCELoss()
        optimizer = optim.Adam(self.model.parameters(), lr=self.config['learning_rate'])
        scheduler = optim.lr_scheduler.ReduceLROnPlateau(
            optimizer, mode='max', factor=0.5, patience=5, verbose=True
        )
        
        # Training loop
        best_val_auc = 0
        patience_counter = 0
        
        for epoch in range(self.config['epochs']):
            # Training phase
            self.model.train()
            train_loss = 0
            train_preds = []
            train_labels = []
            
            for sequences, labels in train_loader:
                sequences = sequences.to(self.device)
                labels = labels.to(self.device)
                
                optimizer.zero_grad()
                outputs = self.model(sequences)
                loss = criterion(outputs, labels)
                loss.backward()
                optimizer.step()
                
                train_loss += loss.item()
                train_preds.extend(outputs.detach().cpu().numpy())
                train_labels.extend(labels.cpu().numpy())
            
            train_loss /= len(train_loader)
            train_auc = roc_auc_score(train_labels, train_preds)
            
            # Validation phase
            self.model.eval()
            val_loss = 0
            val_preds = []
            val_labels = []
            
            with torch.no_grad():
                for sequences, labels in val_loader:
                    sequences = sequences.to(self.device)
                    labels = labels.to(self.device)
                    
                    outputs = self.model(sequences)
                    loss = criterion(outputs, labels)
                    
                    val_loss += loss.item()
                    val_preds.extend(outputs.cpu().numpy())
                    val_labels.extend(labels.cpu().numpy())
            
            val_loss /= len(val_loader)
            val_auc = roc_auc_score(val_labels, val_preds)
            
            # Learning rate scheduling
            scheduler.step(val_auc)
            
            logger.info(
                f"Epoch {epoch+1}/{self.config['epochs']} - "
                f"Train Loss: {train_loss:.4f}, Train AUC: {train_auc:.4f}, "
                f"Val Loss: {val_loss:.4f}, Val AUC: {val_auc:.4f}"
            )
            
            # Early stopping
            if val_auc > best_val_auc:
                best_val_auc = val_auc
                patience_counter = 0
                # Save best model
                self.best_model_state = self.model.state_dict()
            else:
                patience_counter += 1
                if patience_counter >= self.config['early_stopping_patience']:
                    logger.info(f"Early stopping at epoch {epoch+1}")
                    break
        
        # Load best model
        self.model.load_state_dict(self.best_model_state)
        logger.info(f"Best validation AUC: {best_val_auc:.4f}")
        
        return self.model
    
    def predict(self, X_seq: np.ndarray) -> np.ndarray:
        """Make predictions on sequences"""
        self.model.eval()
        
        dataset = TimeSeriesDataset(X_seq, np.zeros(len(X_seq)))  # Dummy labels
        loader = DataLoader(dataset, batch_size=self.config['batch_size'], shuffle=False)
        
        predictions = []
        
        with torch.no_grad():
            for sequences, _ in loader:
                sequences = sequences.to(self.device)
                outputs = self.model(sequences)
                predictions.extend(outputs.cpu().numpy())
        
        return np.array(predictions)
    
    def save_model(self, path: str):
        """Save trained model and scaler"""
        if self.model is None:
            raise ValueError("Model not trained yet")
        
        Path(path).parent.mkdir(parents=True, exist_ok=True)
        
        # Save model state dict
        torch.save({
            'model_state_dict': self.model.state_dict(),
            'config': self.config,
            'scaler': self.scaler
        }, path)
        
        logger.info(f"Model saved to {path}")
    
    def load_model(self, path: str):
        """Load trained model and scaler"""
        checkpoint = torch.load(path, map_location=self.device)
        
        self.config = checkpoint['config']
        self.scaler = checkpoint['scaler']
        
        # Recreate model architecture
        input_size = len(self.scaler.mean_)  # Infer from scaler
        self.model = LSTMModel(
            input_size=input_size,
            hidden_size=self.config['hidden_size'],
            num_layers=self.config['num_layers'],
            dropout=self.config['dropout'],
            bidirectional=self.config['bidirectional']
        ).to(self.device)
        
        self.model.load_state_dict(checkpoint['model_state_dict'])
        self.model.eval()
        
        logger.info(f"Model loaded from {path}")


def train_flood_lstm(
    features_path: str,
    output_path: str
) -> LSTMTrainer:
    """Train LSTM model for flood prediction"""
    logger.info("Loading flood prediction features...")
    df = pd.read_csv(features_path)
    
    target_col = 'flood_target_48h'
    feature_cols = [col for col in df.columns if col not in [
        'time', 'station_id', 'is_flood', target_col
    ]]
    
    trainer = LSTMTrainer()
    
    # Prepare sequences
    X_seq, y = trainer.prepare_sequences(df, feature_cols, target_col)
    
    # Train/validation split
    X_train_seq, X_val_seq, y_train, y_val = train_test_split(
        X_seq, y, test_size=0.2, random_state=42
    )
    
    logger.info(f"Training sequences: {len(X_train_seq)}")
    logger.info(f"Validation sequences: {len(X_val_seq)}")
    logger.info(f"Sequence shape: {X_train_seq.shape}")
    
    # Train model
    trainer.train(X_train_seq, y_train, X_val_seq, y_val)
    
    # Save model
    trainer.save_model(output_path)
    
    return trainer


if __name__ == '__main__':
    logger.info("LSTM trainer ready. Use train_flood_lstm() or train_landslide_lstm()")
