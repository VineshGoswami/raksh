"""
PDF Report Generator for Model Validation
Creates professional validation reports with charts and metrics
"""

import logging
from pathlib import Path
from typing import Dict
from datetime import datetime

try:
    from reportlab.lib.pagesizes import letter, A4
    from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
    from reportlab.lib.units import inch
    from reportlab.lib import colors
    from reportlab.platypus import (
        SimpleDocTemplate, Paragraph, Spacer, Image,
        PageBreak, Table, TableStyle
    )
    from reportlab.lib.enums import TA_CENTER, TA_LEFT
    REPORTLAB_AVAILABLE = True
except ImportError:
    REPORTLAB_AVAILABLE = False
    logging.warning("reportlab not available")

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


class ValidationReportGenerator:
    """
    Generate PDF validation reports
    """
    
    def __init__(self, output_dir: str = './validation_output'):
        self.output_dir = Path(output_dir)
        self.output_dir.mkdir(parents=True, exist_ok=True)
        
    def generate_report(
        self,
        metrics_ensemble: Dict,
        metrics_baseline: Dict,
        comparison_summary: Dict,
        output_filename: str = 'model_validation_report.pdf'
    ):
        """
        Generate comprehensive PDF report
        
        Args:
            metrics_ensemble: Ensemble model metrics
            metrics_baseline: Baseline model metrics
            comparison_summary: Comparison summary dict
            output_filename: Output PDF filename
        """
        if not REPORTLAB_AVAILABLE:
            logger.error("reportlab not available, cannot generate PDF")
            return
        
        logger.info(f"Generating PDF report: {output_filename}")
        
        output_path = self.output_dir / output_filename
        
        # Create document
        doc = SimpleDocTemplate(
            str(output_path),
            pagesize=letter,
            rightMargin=72,
            leftMargin=72,
            topMargin=72,
            bottomMargin=18
        )
        
        # Container for elements
        story = []
        styles = getSampleStyleSheet()
        
        # Custom styles
        title_style = ParagraphStyle(
            'CustomTitle',
            parent=styles['Heading1'],
            fontSize=24,
            textColor=colors.HexColor('#2E86AB'),
            spaceAfter=30,
            alignment=TA_CENTER
        )
        
        heading_style = ParagraphStyle(
            'CustomHeading',
            parent=styles['Heading2'],
            fontSize=16,
            textColor=colors.HexColor('#A23B72'),
            spaceAfter=12,
            spaceBefore=12
        )
        
        # Title
        story.append(Paragraph("Model Validation Report", title_style))
        story.append(Paragraph(f"RakshaDhara Disaster Prediction System", styles['Normal']))
        story.append(Paragraph(f"Generated: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}", styles['Normal']))
        story.append(Spacer(1, 0.3 * inch))
        
        # Executive Summary
        story.append(Paragraph("Executive Summary", heading_style))
        
        summary_text = f"""
        The ensemble AI model demonstrates significant improvements over the CWC baseline:
        <br/><br/>
        • <b>ROC-AUC Score:</b> {metrics_ensemble['roc_auc']:.3f} 
        (+{comparison_summary['roc_auc_improvement_pct']:.1f}% vs baseline)
        <br/>
        • <b>Accuracy:</b> {metrics_ensemble['accuracy']:.1%} 
        (+{comparison_summary['accuracy_improvement_pct']:.1f}% vs baseline)
        <br/>
        • <b>False Positive Reduction:</b> {comparison_summary['fpr_reduction_pct']:.1f}%
        <br/>
        • <b>F1 Score:</b> {metrics_ensemble['f1']:.3f} 
        (+{comparison_summary['f1_improvement_pct']:.1f}% vs baseline)
        <br/><br/>
        <b>Recommendation:</b> Deploy ensemble model for production use with continuous monitoring.
        """
        
        story.append(Paragraph(summary_text, styles['Normal']))
        story.append(Spacer(1, 0.3 * inch))
        
        # Model Performance Table
        story.append(Paragraph("Model Performance Metrics", heading_style))
        
        metrics_data = [
            ['Metric', 'Ensemble Model', 'CWC Baseline', 'Improvement'],
            ['ROC-AUC', f"{metrics_ensemble['roc_auc']:.3f}", 
             f"{metrics_baseline['roc_auc']:.3f}", 
             f"+{comparison_summary['roc_auc_improvement_pct']:.1f}%"],
            ['Accuracy', f"{metrics_ensemble['accuracy']:.1%}", 
             f"{metrics_baseline['accuracy']:.1%}", 
             f"+{comparison_summary['accuracy_improvement_pct']:.1f}%"],
            ['Precision', f"{metrics_ensemble['precision']:.3f}", 
             f"{metrics_baseline['precision']:.3f}", '-'],
            ['Recall', f"{metrics_ensemble['recall']:.3f}", 
             f"{metrics_baseline['recall']:.3f}", '-'],
            ['F1 Score', f"{metrics_ensemble['f1']:.3f}", 
             f"{metrics_baseline['f1']:.3f}", 
             f"+{comparison_summary['f1_improvement_pct']:.1f}%"],
            ['FPR', f"{comparison_summary['ensemble_fpr']:.1%}", 
             f"{comparison_summary['baseline_fpr']:.1%}", 
             f"-{comparison_summary['fpr_reduction_pct']:.1f}%"]
        ]
        
        table = Table(metrics_data, colWidths=[2*inch, 1.5*inch, 1.5*inch, 1.5*inch])
        table.setStyle(TableStyle([
            ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#2E86AB')),
            ('TEXTCOLOR', (0, 0), (-1, 0), colors.whitesmoke),
            ('ALIGN', (0, 0), (-1, -1), 'CENTER'),
            ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
            ('FONTSIZE', (0, 0), (-1, 0), 12),
            ('BOTTOMPADDING', (0, 0), (-1, 0), 12),
            ('BACKGROUND', (0, 1), (-1, -1), colors.beige),
            ('GRID', (0, 0), (-1, -1), 1, colors.black)
        ]))
        
        story.append(table)
        story.append(Spacer(1, 0.3 * inch))
        
        # ROC Curve
        story.append(PageBreak())
        story.append(Paragraph("ROC Curve Analysis", heading_style))
        
        roc_path = self.output_dir / 'roc_curve.png'
        if roc_path.exists():
            story.append(Image(str(roc_path), width=5*inch, height=4*inch))
        
        story.append(Spacer(1, 0.2 * inch))
        
        # Confusion Matrix
        story.append(Paragraph("Confusion Matrix", heading_style))
        
        cm_path = self.output_dir / 'confusion_matrix.png'
        if cm_path.exists():
            story.append(Image(str(cm_path), width=4*inch, height=3*inch))
        
        # False Positive Reduction
        story.append(PageBreak())
        story.append(Paragraph("False Positive Reduction", heading_style))
        
        fpr_path = self.output_dir / 'fpr_reduction.png'
        if fpr_path.exists():
            story.append(Image(str(fpr_path), width=5*inch, height=3*inch))
        
        story.append(Spacer(1, 0.2 * inch))
        
        # Accuracy Timeline
        story.append(Paragraph("48-Hour Forecast Accuracy", heading_style))
        
        timeline_path = self.output_dir / 'accuracy_timeline.png'
        if timeline_path.exists():
            story.append(Image(str(timeline_path), width=6*inch, height=3*inch))
        
        # Recommendations
        story.append(PageBreak())
        story.append(Paragraph("Recommendations", heading_style))
        
        recommendations_text = """
        <b>1. Deployment Strategy</b>
        <br/>
        • Deploy ensemble model to production environment
        <br/>
        • Implement gradual rollout with A/B testing
        <br/>
        • Monitor performance metrics daily for first month
        <br/><br/>
        <b>2. Monitoring Plan</b>
        <br/>
        • Track ROC-AUC, accuracy, and FPR weekly
        <br/>
        • Set up alerts for performance degradation (>5% drop)
        <br/>
        • Maintain performance log for continuous improvement
        <br/><br/>
        <b>3. Improvement Areas</b>
        <br/>
        • Collect more training data for edge cases
        <br/>
        • Implement active learning for model updates
        <br/>
        • Explore additional features (satellite imagery, social media)
        <br/><br/>
        <b>4. Trust Index Integration</b>
        <br/>
        • Use model confidence scores for trust index calculation
        <br/>
        • Track historical accuracy for reliability scoring
        <br/>
        • Reduce alert fatigue through intelligent filtering
        """
        
        story.append(Paragraph(recommendations_text, styles['Normal']))
        
        # Build PDF
        doc.build(story)
        
        logger.info(f"PDF report generated: {output_path}")
        
        return str(output_path)


# Example usage
if __name__ == '__main__':
    if REPORTLAB_AVAILABLE:
        # Mock metrics
        metrics_ensemble = {
            'roc_auc': 0.92,
            'accuracy': 0.88,
            'precision': 0.85,
            'recall': 0.87,
            'f1': 0.86
        }
        
        metrics_baseline = {
            'roc_auc': 0.78,
            'accuracy': 0.75,
            'precision': 0.72,
            'recall': 0.74,
            'f1': 0.73
        }
        
        comparison_summary = {
            'roc_auc_improvement_pct': 17.9,
            'accuracy_improvement_pct': 17.3,
            'f1_improvement_pct': 17.8,
            'fpr_reduction_pct': 68.0,
            'ensemble_fpr': 0.08,
            'baseline_fpr': 0.25
        }
        
        generator = ValidationReportGenerator()
        report_path = generator.generate_report(
            metrics_ensemble,
            metrics_baseline,
            comparison_summary
        )
        
        print(f"Report generated: {report_path}")
    else:
        print("reportlab not available")
