from fastapi import FastAPI, Depends, HTTPException
from app.database import engine, Base
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from typing import List
from . import models, database, schemas
from sqlalchemy.exc import OperationalError, IntegrityError

app = FastAPI(title="Panaderia D'Liz API")
models.Base.metadata.create_all(bind=engine)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/", tags=["Root"])
def read_root():
    return {"message": "API de Panadería D'Liz funcionando correctamente"}

def get_db():
    db = database.SessionLocal()
    try:
        yield db
    finally:
        db.close()

# --- RUTAS PROVEEDORES ---
@app.get("/proveedores/", response_model=List[schemas.Proveedor], tags=["Proveedores"])
def obtener_proveedores(db: Session = Depends(get_db)):
    return db.query(models.Proveedor).all()

@app.post("/proveedores/", response_model=schemas.Proveedor, tags=["Proveedores"])
def crear_proveedor(proveedor: schemas.ProveedorCreate, db: Session = Depends(get_db)):
    nuevo = models.Proveedor(**proveedor.model_dump())
    db.add(nuevo)
    db.commit()
    db.refresh(nuevo)
    return nuevo

# --- ACTUALIZAR PROVEEDOR (PUT) ---
@app.put("/proveedores/{id_prov}", response_model=schemas.Proveedor, tags=["Proveedores"])
def actualizar_proveedor(id_prov: int, proveedor_actualizado: schemas.ProveedorCreate, db: Session = Depends(get_db)):
    db_proveedor = db.query(models.Proveedor).filter(models.Proveedor.id_proveedor == id_prov).first()
    if not db_proveedor:
        raise HTTPException(status_code=404, detail="Proveedor no encontrado")
    
    for var, value in proveedor_actualizado.model_dump().items():
        setattr(db_proveedor, var, value)
    
    db.commit()
    db.refresh(db_proveedor)
    return db_proveedor

# --- ELIMINAR PROVEEDOR (DELETE) ---
@app.delete("/proveedores/{id_prov}", tags=["Proveedores"])
def eliminar_proveedor(id_prov: int, db: Session = Depends(get_db)):
    db_proveedor = db.query(models.Proveedor).filter(models.Proveedor.id_proveedor == id_prov).first()
    if not db_proveedor:
        raise HTTPException(status_code=404, detail="Proveedor no encontrado")
    db_proveedor.activo = False

    db.commit()
    return {"message": "Proveedor eliminado con éxito"}

# --- RUTAS PRODUCTOS ---
@app.get("/productos/", response_model=List[schemas.Producto], tags=["Productos"])
def obtener_productos(db: Session = Depends(get_db)):
    return db.query(models.Producto).all()

@app.post("/productos/", response_model=schemas.Producto, tags=["Productos"])
def crear_producto(producto: schemas.ProductoCreate, db: Session = Depends(get_db)):
    nuevo = models.Producto(**producto.model_dump())
    db.add(nuevo)
    db.commit()
    db.refresh(nuevo)
    return nuevo

@app.put("/productos/{id_producto}", response_model=schemas.Producto, tags=["Productos"])
def actualizar_producto(id_producto: int, producto_actualizado: schemas.ProductoCreate, db: Session = Depends(get_db)):
    db_producto = db.query(models.Producto).filter(models.Producto.id_producto == id_producto).first()
    if not db_producto:
        raise HTTPException(status_code=404, detail="Producto no encontrado")
    
    for key, value in producto_actualizado.model_dump().items():
        setattr(db_producto, key, value)
        
    db.commit()
    db.refresh(db_producto)
    return db_producto

# --- ELIMINAR PRODUCTO (DELETE) ---
@app.delete("/productos/{id_producto}", tags=["Productos"])
def eliminar_producto(id_producto: int, db: Session = Depends(get_db)):
    db_producto = db.query(models.Producto).filter(models.Producto.id_producto == id_producto).first()
    if not db_producto:
        raise HTTPException(status_code=404, detail="Producto no encontrado")
    
    try:
        db.delete(db_producto)
        db.commit()
        return {"message": "Producto eliminado con éxito"}
    except IntegrityError:
        db.rollback()
        # Esta protección evita que el sistema explote si intentas borrar un pan que ya se vendió en alguna factura
        raise HTTPException(
            status_code=400, 
            detail="No se puede eliminar el producto porque ya tiene ventas registradas en el historial de pedidos."
        )

# --- RUTAS INSUMOS ---
@app.get("/insumos/", response_model=List[schemas.Insumo], tags=["Insumos"])
def obtener_insumos(db: Session = Depends(get_db)):
    return db.query(models.Insumos).all()

@app.get("/insumos/proveedor/{id_proveedor}", response_model=List[schemas.Insumo], tags=["Insumos"])
def obtener_insumos_por_proveedor(id_proveedor: int, db: Session = Depends(get_db)):
    # Buscamos en la tabla de insumos filtrando por la FK de tu MySQL local
    return db.query(models.Insumos).filter(models.Insumos.id_proveedor == id_proveedor).all()

@app.post("/insumos/", response_model=schemas.Insumo, tags=["Insumos"])
def crear_insumo(insumo: schemas.InsumoCreate, db: Session = Depends(get_db)):
    nuevo_insumo = models.Insumos(**insumo.model_dump())
    db.add(nuevo_insumo)
    db.commit()
    db.refresh(nuevo_insumo)
    return nuevo_insumo

@app.put("/insumos/{id_insumo}", response_model=schemas.Insumo, tags=["Insumos"])
def actualizar_insumo(id_insumo: int, insumo_actualizado: schemas.InsumoCreate, db: Session = Depends(get_db)):
    db_insumo = db.query(models.Insumos).filter(models.Insumos.id_insumos == id_insumo).first()
    if not db_insumo:
        raise HTTPException(status_code=404, detail="Insumo no encontrado")
    
    for key, value in insumo_actualizado.model_dump().items():
        setattr(db_insumo, key, value)
        
    db.commit()
    db.refresh(db_insumo)
    return db_insumo

# --- RUTAS CLIENTES ---
@app.get("/clientes/", response_model=List[schemas.Cliente], tags=["Clientes"])
def obtener_clientes(db: Session = Depends(get_db)):
    return db.query(models.Cliente).all()

@app.post("/clientes/", response_model=schemas.Cliente, tags=["Clientes"])
def crear_cliente(cliente: schemas.ClienteCreate, db: Session = Depends(get_db)):
    nuevo_cliente = models.Cliente(**cliente.model_dump())
    db.add(nuevo_cliente)
    db.commit()
    db.refresh(nuevo_cliente)
    return nuevo_cliente

@app.put("/clientes/{id_cliente}", response_model=schemas.Cliente, tags=["Clientes"])
def modificar_cliente(id_cliente: int, cliente_update: schemas.ClienteUpdate, db: Session = Depends(get_db)):
    db_cliente = db.query(models.Cliente).filter(models.Cliente.id_cliente == id_cliente).first()
    if not db_cliente:
        raise HTTPException(status_code=404, detail="Cliente no encontrado")
    
    for key, value in cliente_update.model_dump(exclude_unset=True).items():
        setattr(db_cliente, key, value)
        
    db.commit()
    db.refresh(db_cliente)
    return db_cliente

@app.delete("/clientes/{id_cliente}", tags=["Clientes"])
def eliminar_cliente(id_cliente: int, db: Session = Depends(get_db)):
    db_cliente = db.query(models.Cliente).filter(models.Cliente.id_cliente == id_cliente).first()
    if not db_cliente:
        raise HTTPException(status_code=404, detail="Cliente no encontrado")
    
    db_cliente.activo = False

    db.commit()
    return {"message": f"Cliente con ID {id_cliente} eliminado correctamente"}

# --- RUTA VENTAS ---
@app.post("/pedidos/", response_model=schemas.Pedido, tags=["Ventas"])
def crear_venta(pedido: schemas.PedidoCreate, db: Session = Depends(get_db)):
    try:
        # 1. Calculamos el total real sumando precio_unit * cantidad de cada detalle
        total_real = sum(item.precio_unit * item.cantidad for item in pedido.detalles)

        # 2. Creamos la cabecera del pedido con el total correcto
        db_pedido = models.Pedido(
            id_cliente=pedido.id_cliente,
            total=total_real
        )
        db.add(db_pedido)
        db.flush()  # Obtenemos el id_pedido sin cerrar la transacción

        # 3. Registramos los productos y descontamos stock dentro de la misma transacción
        for item in pedido.detalles:
            producto = db.query(models.Producto).filter(
                models.Producto.id_producto == item.id_producto
            ).with_for_update().first()

            if not producto:
                raise HTTPException(status_code=404, detail=f"Producto {item.id_producto} no encontrado")

            if producto.stock < item.cantidad:
                raise HTTPException(
                    status_code=400,
                    detail=f"Stock insuficiente para '{producto.nombre}'. Disponible: {producto.stock}, solicitado: {item.cantidad}"
                )

            # Descontamos el stock
            producto.stock -= item.cantidad

            detalle = models.Detalle_Pedido(
                id_pedido=db_pedido.id_pedido,
                id_producto=item.id_producto,
                cantidad=item.cantidad,
                precio_unit=item.precio_unit
            )
            db.add(detalle)

        # 4. Un solo commit para toda la operación (atómica)
        db.commit()
        db.refresh(db_pedido)
        return db_pedido

    except HTTPException:
        db.rollback()
        raise
    except (OperationalError, IntegrityError, Exception) as e:
        db.rollback()
        error_msg = str(getattr(e, 'orig', e))

        if "vencido" in error_msg.lower():
            raise HTTPException(
                status_code=400,
                detail="Control de Inventario: No se puede procesar la venta porque el producto está vencido."
            )

        raise HTTPException(
            status_code=500,
            detail=f"Error en base de datos al procesar venta: {error_msg}"
        )

# --- NUEVOS ENDPOINTS ADICIONALES PARA EL FRONTEND AVANZADO ---
@app.get("/pedidos/", response_model=List[schemas.PedidoConDetalles], tags=["Ventas"])
def obtener_historial_pedidos(db: Session = Depends(get_db)):
    pedidos = db.query(models.Pedido).order_by(models.Pedido.fecha_pedido.desc()).all()

    prod_cache: dict = {}
    result = []
    for pedido in pedidos:
        detalles_enriquecidos = []
        for d in pedido.detalles:
            if d.id_producto not in prod_cache:
                prod = db.query(models.Producto).filter(
                    models.Producto.id_producto == d.id_producto
                ).first()
                prod_cache[d.id_producto] = prod.nombre if prod else f"Producto #{d.id_producto}"
            detalles_enriquecidos.append(schemas.DetallePedido(
                id_pedido=d.id_pedido,
                id_producto=d.id_producto,
                cantidad=d.cantidad,
                precio_unit=d.precio_unit,
                nombre_producto=prod_cache[d.id_producto],
                subtotal=d.precio_unit * d.cantidad,
            ))
        result.append(schemas.PedidoConDetalles(
            id_pedido=pedido.id_pedido,
            id_cliente=pedido.id_cliente,
            total=pedido.total,
            fecha_pedido=pedido.fecha_pedido,
            detalles=detalles_enriquecidos,
        ))

    return result

@app.put("/pedidos/{id_pedido}", response_model=schemas.Pedido, tags=["Ventas"])
def editar_pedido(id_pedido: int, pedido_editado: schemas.PedidoUpdate, db: Session = Depends(get_db)):
    pedido_db = db.query(models.Pedido).filter(models.Pedido.id_pedido == id_pedido).first()
    if not pedido_db:
        raise HTTPException(status_code=404, detail="Pedido no encontrado")
    
    pedido_db.total = pedido_editado.total
    # Se eliminó la línea pedido_db.estado = pedido_editado.estado porque 'estado' no existe en el modelo
    
    # Limpiamos las líneas viejas para re-insertar de forma segura sobre la clave compuesta
    db.query(models.Detalle_Pedido).filter(models.Detalle_Pedido.id_pedido == id_pedido).delete()
    
    for item in pedido_editado.detalles:
        detalle = models.Detalle_Pedido(
            id_pedido=id_pedido,
            id_producto=item.id_producto,
            cantidad=item.cantidad,
            precio_unit=item.precio_unit
        )
        db.add(detalle)
        
    db.commit()
    db.refresh(pedido_db)
    return pedido_db