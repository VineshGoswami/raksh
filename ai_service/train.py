import torch
import torch.nn as nn
import torch.optim as optim
from torch.utils.data import DataLoader, TensorDataset
import pandas as pd
import numpy as np
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import StandardScaler
import os
import logging
from database import fetch_training_data
from models import RiskNeuralNet

# Setup logging
logging.basicConfig(
    filename='ai_service.log',
    level=logging.INFO,
    format='%(asctime)s - %(levelname)s - %(message)s'
)

# Global state for training progress
training_status = {
    "is_training": False,
    "progress": 0.0,
    "current_loss": 0.0,
    "accuracy": 0.0,
    "epochs_completed": 0,
    "total_epochs": 100,
    "error": None
}

def train_model():
    global training_status
    training_status["is_training"] = True
    training_status["error"] = None
    
    try:
        logging.info("🚀 Starting training process...")
        flood_data, landslide_data = fetch_training_data()
        
        # Process Flood Data
        df = pd.DataFrame(flood_data)
        if df.empty:
            logging.error("No flood data found in database.")
            training_status["is_training"] = False
            training_status["error"] = "No data for training"
            return
            
        # Data Cleaning: Handle missing values
        required_cols = ['latitude', 'longitude', 'elevation_m', 'historical_floods', 'monsoon_vulnerability']
        for col in required_cols:
            if col not in df.columns:
                df[col] = 0
            df[col] = pd.to_numeric(df[col], errors='coerce').fillna(0)
        
        logging.info(f"Processing {len(df)} records for training.")
        
        X = df[required_cols].values
        y = df['target'].values
        
        # Preprocessing
        scaler = StandardScaler()
        X = scaler.fit_transform(X)
        
        X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)
        
        # Convert to Tensors
        X_train = torch.FloatTensor(X_train)
        y_train = torch.LongTensor(y_train)
        X_test = torch.FloatTensor(X_test)
        y_test = torch.LongTensor(y_test)
        
        train_dataset = TensorDataset(X_train, y_train)
        train_loader = DataLoader(train_dataset, batch_size=min(32, len(X_train)), shuffle=True)
        
        # Initialize Model
        model = RiskNeuralNet(input_size=len(required_cols), num_classes=4)
        criterion = nn.CrossEntropyLoss()
        optimizer = optim.Adam(model.parameters(), lr=0.001)
        
        # Training Loop
        num_epochs = 100
        training_status["total_epochs"] = num_epochs
        
        for epoch in range(num_epochs):
            model.train()
            running_loss = 0.0
            for inputs, labels in train_loader:
                optimizer.zero_grad()
                outputs = model(inputs)
                loss = criterion(outputs, labels)
                loss.backward()
                optimizer.step()
                running_loss += loss.item()
                
            # Update Status
            training_status["epochs_completed"] = epoch + 1
            loss_val = running_loss / max(1, len(train_loader))
            training_status["current_loss"] = 0.0 if np.isnan(loss_val) else float(loss_val)
            training_status["progress"] = float(((epoch + 1) / num_epochs) * 100)
            
            if (epoch + 1) % 10 == 0:
                logging.info(f"Epoch [{epoch+1}/{num_epochs}], Loss: {training_status['current_loss']:.4f}")
                
        # Evaluation
        model.eval()
        with torch.no_grad():
            test_outputs = model(X_test)
            _, predicted = torch.max(test_outputs.data, 1)
            correct = (predicted == y_test).sum().item()
            training_status["accuracy"] = (correct / y_test.size(0)) * 100
            
        # Save Model and Scaler
        if not os.path.exists('models'):
            os.makedirs('models')
            
        torch.save({
            'model_state_dict': model.state_dict(),
            'scaler': scaler
        }, 'models/flood_model.pth')
        
        logging.info(f"✅ Training complete. Accuracy: {training_status['accuracy']:.2f}%")
        
    except Exception as e:
        logging.error(f"❌ Training failed: {str(e)}")
        training_status["error"] = str(e)
    finally:
        training_status["is_training"] = False

def get_status():
    return training_status
