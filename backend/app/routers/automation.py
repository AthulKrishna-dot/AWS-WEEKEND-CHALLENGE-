from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.database import get_db
from app.auth import get_current_user
from app import models, schemas

router = APIRouter(prefix="/api/automation", tags=["automation"])

@router.get("", response_model=list[schemas.AutomationRuleResponse])
def get_rules(
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    return db.query(models.AutomationRule).filter(models.AutomationRule.user_id == current_user.id).all()

@router.post("", response_model=schemas.AutomationRuleResponse, status_code=status.HTTP_201_CREATED)
def create_rule(
    rule_in: schemas.AutomationRuleCreate,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    rule = models.AutomationRule(
        user_id=current_user.id,
        name=rule_in.name,
        trigger_type=rule_in.trigger_type,
        trigger_config=rule_in.trigger_config,
        action_type=rule_in.action_type,
        action_config=rule_in.action_config,
        is_active=rule_in.is_active
    )
    db.add(rule)
    db.commit()
    db.refresh(rule)
    return rule

@router.put("/{rule_id}", response_model=schemas.AutomationRuleResponse)
def update_rule(
    rule_id: int,
    rule_update: schemas.AutomationRuleUpdate,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    rule = db.query(models.AutomationRule).filter(models.AutomationRule.id == rule_id, models.AutomationRule.user_id == current_user.id).first()
    if not rule:
        raise HTTPException(status_code=404, detail="Rule not found")
        
    update_data = rule_update.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(rule, field, value)
        
    db.commit()
    db.refresh(rule)
    return rule

@router.delete("/{rule_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_rule(
    rule_id: int,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    rule = db.query(models.AutomationRule).filter(models.AutomationRule.id == rule_id, models.AutomationRule.user_id == current_user.id).first()
    if not rule:
        raise HTTPException(status_code=404, detail="Rule not found")
        
    db.delete(rule)
    db.commit()
    return None

@router.post("/trigger/{rule_id}")
def trigger_rule_manually(
    rule_id: int,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Executes a workflow rule action manually to test the trigger-action flow."""
    rule = db.query(models.AutomationRule).filter(models.AutomationRule.id == rule_id, models.AutomationRule.user_id == current_user.id).first()
    if not rule:
        raise HTTPException(status_code=404, detail="Rule not found")
        
    # Simulate execution based on action type
    message = f"Manually executed rule '{rule.name}'. Trigger: {rule.trigger_type} -> Action: {rule.action_type}"
    
    # Insert notification to prove execution
    notif = models.Notification(
        user_id=current_user.id,
        title=f"Workflow Triggered: {rule.name}",
        message=message,
        type="custom"
    )
    db.add(notif)
    db.commit()
    
    return {"status": "success", "message": message}
