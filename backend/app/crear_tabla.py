import sys
sys.path.append('.')
from database import engine
from models import Base

# Esto busca los modelos nuevos (Merma) y los crea en la base de datos
Base.metadata.create_all(bind=engine)
print('¡Tabla Merma creada con éxito en SQL Server!')