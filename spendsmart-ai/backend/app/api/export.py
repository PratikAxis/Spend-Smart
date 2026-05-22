import io
import datetime
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session
import pandas as pd

# ReportLab imports for PDF generation
from reportlab.lib.pagesizes import letter
from reportlab.lib import colors
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle

from ..database import get_db
from ..models import Transaction
from ..auth.helpers import get_current_user, User

router = APIRouter(prefix="/api/export")

@router.get("/excel")
def export_transactions_excel(
    type: Optional[str] = None,
    category: Optional[str] = None,
    start_date: Optional[str] = None,
    end_date: Optional[str] = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    query = db.query(Transaction).filter(Transaction.user_id == current_user.id)
    
    if type:
        query = query.filter(Transaction.type == type)
    if category:
        query = query.filter(Transaction.category == category)
    if start_date:
        try:
            start = datetime.datetime.strptime(start_date, "%Y-%m-%d").date()
            query = query.filter(Transaction.date >= start)
        except ValueError:
            pass
    if end_date:
        try:
            end = datetime.datetime.strptime(end_date, "%Y-%m-%d").date()
            query = query.filter(Transaction.date <= end)
        except ValueError:
            pass
            
    txns = query.order_by(Transaction.date.desc()).all()
    
    # Build list of dicts for dataframe
    data = []
    for t in txns:
        data.append({
            "Date": t.date.strftime("%Y-%m-%d"),
            "Type": t.type.capitalize(),
            "Category": t.category,
            "Amount (INR)": t.amount,
            "Notes": t.notes or "",
            "Impulse Buy (Anomaly)": "Yes" if t.is_anomaly else "No"
        })
        
    df = pd.DataFrame(data)
    if df.empty:
        # If no data, put columns anyway
        df = pd.DataFrame(columns=["Date", "Type", "Category", "Amount (INR)", "Notes", "Impulse Buy (Anomaly)"])
        
    # Write to a buffer
    buffer = io.BytesIO()
    with pd.ExcelWriter(buffer, engine="openpyxl") as writer:
        df.to_excel(writer, index=False, sheet_name="Transactions")
        
        # Style sheet
        workbook = writer.book
        worksheet = writer.sheets["Transactions"]
        # Auto-adjust column widths
        for col in worksheet.columns:
            max_len = max(len(str(val or '')) for val in col)
            col_letter = col[0].column_letter
            worksheet.column_dimensions[col_letter].width = max(max_len + 3, 12)
            
    buffer.seek(0)
    
    filename = f"spendsmart_export_{datetime.date.today().strftime('%Y%m%d')}.xlsx"
    return StreamingResponse(
        buffer,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": f"attachment; filename={filename}"}
    )

@router.get("/pdf")
def export_transactions_pdf(
    type: Optional[str] = None,
    category: Optional[str] = None,
    start_date: Optional[str] = None,
    end_date: Optional[str] = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    query = db.query(Transaction).filter(Transaction.user_id == current_user.id)
    
    if type:
        query = query.filter(Transaction.type == type)
    if category:
        query = query.filter(Transaction.category == category)
    if start_date:
        try:
            start = datetime.datetime.strptime(start_date, "%Y-%m-%d").date()
            query = query.filter(Transaction.date >= start)
        except ValueError:
            pass
    if end_date:
        try:
            end = datetime.datetime.strptime(end_date, "%Y-%m-%d").date()
            query = query.filter(Transaction.date <= end)
        except ValueError:
            pass
            
    txns = query.order_by(Transaction.date.desc()).all()
    
    # Calculate some summary stats for the PDF header
    total_income = sum(t.amount for t in txns if t.type == "income")
    total_expense = sum(t.amount for t in txns if t.type == "expense")
    net_savings = total_income - total_expense
    
    buffer = io.BytesIO()
    doc = SimpleDocTemplate(
        buffer,
        pagesize=letter,
        rightMargin=40,
        leftMargin=40,
        topMargin=40,
        bottomMargin=40
    )
    
    styles = getSampleStyleSheet()
    
    # Define custom styles
    title_style = ParagraphStyle(
        'DocTitle',
        parent=styles['Heading1'],
        fontName='Helvetica-Bold',
        fontSize=24,
        textColor=colors.HexColor('#6c6fff'),
        spaceAfter=15
    )
    
    subtitle_style = ParagraphStyle(
        'DocSubtitle',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=10,
        textColor=colors.HexColor('#718096'),
        spaceAfter=20
    )
    
    section_heading = ParagraphStyle(
        'SectionHeading',
        parent=styles['Heading2'],
        fontName='Helvetica-Bold',
        fontSize=14,
        textColor=colors.HexColor('#1a202c'),
        spaceBefore=10,
        spaceAfter=10
    )
    
    body_style = ParagraphStyle(
        'BodyTextCustom',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=10,
        textColor=colors.HexColor('#2d3748')
    )
    
    story = []
    
    # Title & Subtitle
    story.append(Paragraph("SpendSmart AI", title_style))
    story.append(Paragraph(f"Financial Account Statement - Generated on {datetime.datetime.now().strftime('%Y-%m-%d %H:%M')}", subtitle_style))
    story.append(Spacer(1, 10))
    
    # Student Details & Overview Cards
    overview_data = [
        [Paragraph(f"<b>Student Name:</b> {current_user.name}", body_style), Paragraph(f"<b>Monthly Budget:</b> ₹{current_user.monthly_budget}", body_style)],
        [Paragraph(f"<b>Total Income in Period:</b> ₹{total_income}", body_style), Paragraph(f"<b>Total Expenses in Period:</b> ₹{total_expense}", body_style)],
        [Paragraph(f"<b>Net Savings in Period:</b> ₹{net_savings}", body_style), Paragraph(f"<b>Target Savings Goal:</b> ₹{current_user.saving_goal}", body_style)]
    ]
    
    overview_table = Table(overview_data, colWidths=[260, 260])
    overview_table.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,-1), colors.HexColor('#f7fafc')),
        ('PADDING', (0,0), (-1,-1), 8),
        ('BOX', (0,0), (-1,-1), 1, colors.HexColor('#e2e8f0')),
        ('VALIGN', (0,0), (-1,-1), 'MIDDLE'),
        ('LINEBELOW', (0,0), (-1,0), 0.5, colors.HexColor('#e2e8f0')),
        ('LINEBELOW', (0,1), (-1,1), 0.5, colors.HexColor('#e2e8f0')),
    ]))
    
    story.append(Paragraph("Financial Summary Overview", section_heading))
    story.append(overview_table)
    story.append(Spacer(1, 20))
    
    # Transaction Table
    story.append(Paragraph("Detailed Transactions List", section_heading))
    
    table_data = [["Date", "Type", "Category", "Amount (INR)", "Notes", "Impulse?"]]
    for t in txns:
        table_data.append([
            t.date.strftime("%Y-%m-%d"),
            t.type.capitalize(),
            t.category,
            f"Rs. {t.amount}",
            t.notes or "-",
            "Yes" if t.is_anomaly else "No"
        ])
        
    tx_table = Table(table_data, colWidths=[70, 60, 95, 80, 165, 50])
    
    # Add table style
    t_style = TableStyle([
        ('BACKGROUND', (0,0), (-1,0), colors.HexColor('#6c6fff')),
        ('TEXTCOLOR', (0,0), (-1,0), colors.white),
        ('FONTNAME', (0,0), (-1,0), 'Helvetica-Bold'),
        ('FONTSIZE', (0,0), (-1,0), 10),
        ('BOTTOMPADDING', (0,0), (-1,0), 8),
        ('PADDING', (0,0), (-1,-1), 6),
        ('ALIGN', (0,0), (-1,-1), 'LEFT'),
        ('GRID', (0,0), (-1,-1), 0.5, colors.HexColor('#cbd5e0')),
        ('VALIGN', (0,0), (-1,-1), 'MIDDLE'),
    ])
    
    # Alternating row colors and red highlighting for anomalies
    for i in range(1, len(table_data)):
        bg_color = colors.HexColor('#f7fafc') if i % 2 == 0 else colors.white
        t_style.add('BACKGROUND', (0, i), (-1, i), bg_color)
        
        # If it's an anomaly, make the text red or highlight it
        if table_data[i][5] == "Yes":
            t_style.add('TEXTCOLOR', (3, i), (3, i), colors.HexColor('#ff5f6d'))
            t_style.add('FONTNAME', (3, i), (3, i), 'Helvetica-Bold')
            
    tx_table.setStyle(t_style)
    story.append(tx_table)
    
    doc.build(story)
    buffer.seek(0)
    
    filename = f"spendsmart_statement_{datetime.date.today().strftime('%Y%m%d')}.pdf"
    return StreamingResponse(
        buffer,
        media_type="application/pdf",
        headers={"Content-Disposition": f"attachment; filename={filename}"}
    )
