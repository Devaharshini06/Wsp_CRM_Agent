import uuid
import datetime
from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from backend.app.database import get_db
from backend.app.models.models import CompanySettingsModel, ServiceItemModel, ProductItemModel, FaqItemModel, MenuOptionModel
from backend.app.schemas import schemas

router = APIRouter(prefix="/api/config", tags=["SaaS Configuration Panel"])

# --- COMPANY METADATA ---
@router.get("/company", response_model=schemas.CompanySettings)
def get_company_details(db: Session = Depends(get_db)):
    company = db.query(CompanySettingsModel).first()
    if not company:
        # Create default tenant settings if empty
        company = CompanySettingsModel(
            id="default-company",
            name="Apex Horizons Landholdings",
            description="Premium residential property assets manager.",
            email="sales@apexhorizons.co.in",
            phone="+919998887766",
            address="Skyline Tower, MG Road, Bangalore",
            website="https://apexhorizons.co.in"
        )
        db.add(company)
        db.commit()
        db.refresh(company)
    return company

@router.put("/company", response_model=schemas.CompanySettings)
def update_company_details(payload: schemas.CompanySettingsBase, db: Session = Depends(get_db)):
    company = db.query(CompanySettingsModel).first()
    if not company:
        company = CompanySettingsModel(id="default-company")
        db.add(company)
    
    for key, val in payload.dict().items():
        setattr(company, key, val)
    
    company.updated_at = datetime.datetime.utcnow()
    db.commit()
    db.refresh(company)
    return company


# --- SERVICES REGISTRY ---
@router.post("/services", response_model=schemas.ServiceItem, status_code=status.HTTP_201_CREATED)
def add_service_portfolio(payload: schemas.ServiceItemCreate, db: Session = Depends(get_db)):
    srv_id = payload.id or f"srv-{str(uuid.uuid4())[:8]}"
    db_srv = ServiceItemModel(
        id=srv_id,
        name=payload.name,
        description=payload.description,
        image_keyword=payload.image_keyword,
        attachment_name=payload.attachment_name
    )
    db.add(db_srv)
    db.commit()
    db.refresh(db_srv)
    return db_srv

@router.get("/services", response_model=List[schemas.ServiceItem])
def list_services_portfolio(db: Session = Depends(get_db)):
    return db.query(ServiceItemModel).order_by(ServiceItemModel.name.asc()).all()

@router.delete("/services/{service_id}", status_code=status.HTTP_204_NO_CONTENT)
def remove_service_portfolio(service_id: str, db: Session = Depends(get_db)):
    db_srv = db.query(ServiceItemModel).filter(ServiceItemModel.id == service_id).first()
    if not db_srv:
        raise HTTPException(status_code=404, detail="Service registry entry not found.")
    db.delete(db_srv)
    db.commit()
    return

# --- PRODUCTS INVENTORY ---
@router.post("/products", response_model=schemas.ProductItem, status_code=status.HTTP_201_CREATED)
def add_product_inventory(payload: schemas.ProductItemCreate, db: Session = Depends(get_db)):
    prd_id = payload.id or f"prd-{str(uuid.uuid4())[:8]}"
    db_prd = ProductItemModel(
        id=prd_id,
        name=payload.name,
        price=payload.price,
        currency=payload.currency,
        is_available=payload.is_available,
        description=payload.description
    )
    db.add(db_prd)
    db.commit()
    db.refresh(db_prd)
    return db_prd

@router.get("/products", response_model=List[schemas.ProductItem])
def list_products_inventory(db: Session = Depends(get_db)):
    return db.query(ProductItemModel).order_by(ProductItemModel.name.asc()).all()

@router.patch("/products/{product_id}", response_model=schemas.ProductItem)
def update_product_inventory(product_id: str, payload: schemas.ProductItemUpdate, db: Session = Depends(get_db)):
    db_prd = db.query(ProductItemModel).filter(ProductItemModel.id == product_id).first()
    if not db_prd:
        raise HTTPException(status_code=404, detail="Product inventory item not found.")
    update_data = payload.dict(exclude_unset=True)
    for key, val in update_data.items():
        setattr(db_prd, key, val)
    db.commit()
    db.refresh(db_prd)
    return db_prd

@router.delete("/products/{product_id}", status_code=status.HTTP_204_NO_CONTENT)
def remove_product_inventory(product_id: str, db: Session = Depends(get_db)):
    db_prd = db.query(ProductItemModel).filter(ProductItemModel.id == product_id).first()
    if not db_prd:
        raise HTTPException(status_code=404, detail="Product inventory item not found.")
    db.delete(db_prd)
    db.commit()
    return


# --- FAQS DATASET ---
@router.post("/faqs", response_model=schemas.FaqItem, status_code=status.HTTP_201_CREATED)
def add_faq_item(payload: schemas.FaqItemCreate, db: Session = Depends(get_db)):
    faq_id = payload.id or f"faq-{str(uuid.uuid4())[:8]}"
    db_faq = FaqItemModel(
        id=faq_id,
        category=payload.category,
        question=payload.question,
        answer=payload.answer
    )
    db.add(db_faq)
    db.commit()
    db.refresh(db_faq)
    return db_faq

@router.get("/faqs", response_model=List[schemas.FaqItem])
def list_faqs_dataset(db: Session = Depends(get_db)):
    return db.query(FaqItemModel).order_by(FaqItemModel.category.asc(), FaqItemModel.id.asc()).all()

@router.delete("/faqs/{faq_id}", status_code=status.HTTP_204_NO_CONTENT)
def remove_faq_item(faq_id: str, db: Session = Depends(get_db)):
    db_faq = db.query(FaqItemModel).filter(FaqItemModel.id == faq_id).first()
    if not db_faq:
        raise HTTPException(status_code=404, detail="FAQ item entry not found.")
    db.delete(db_faq)
    db.commit()
    return


# --- INTERACTIVE MENU NODES ---
@router.post("/menu-options", response_model=schemas.MenuOption, status_code=status.HTTP_201_CREATED)
def add_menu_trigger(payload: schemas.MenuOptionCreate, db: Session = Depends(get_db)):
    opt_id = payload.id or f"opt-{str(uuid.uuid4())[:8]}"
    db_opt = MenuOptionModel(
        id=opt_id,
        key_trigger=payload.key_trigger,
        label=payload.label,
        action_type=payload.action_type,
        response_content=payload.response_content,
        parent_option_id=payload.parent_option_id,
        sort_order=payload.sort_order
    )
    db.add(db_opt)
    db.commit()
    db.refresh(db_opt)
    return db_opt

@router.get("/menu-options", response_model=List[schemas.MenuOption])
def list_menu_triggers(db: Session = Depends(get_db)):
    return db.query(MenuOptionModel).order_by(MenuOptionModel.sort_order.asc(), MenuOptionModel.key_trigger.asc()).all()

@router.patch("/menu-options/{option_id}", response_model=schemas.MenuOption)
def update_menu_trigger(option_id: str, payload: schemas.MenuOptionUpdate, db: Session = Depends(get_db)):
    db_opt = db.query(MenuOptionModel).filter(MenuOptionModel.id == option_id).first()
    if not db_opt:
        raise HTTPException(status_code=404, detail="Interactive menu option node not found.")
    update_data = payload.dict(exclude_unset=True)
    for key, val in update_data.items():
        setattr(db_opt, key, val)
    db.commit()
    db.refresh(db_opt)
    return db_opt

@router.delete("/menu-options/{option_id}", status_code=status.HTTP_204_NO_CONTENT)
def remove_menu_trigger(option_id: str, db: Session = Depends(get_db)):
    db_opt = db.query(MenuOptionModel).filter(MenuOptionModel.id == option_id).first()
    if not db_opt:
        raise HTTPException(status_code=404, detail="Interactive menu option node not found.")
    db.delete(db_opt)
    db.commit()
    return
