from sqlalchemy import Column, Integer, String, Numeric, ForeignKey, DateTime, Text, Date, text
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from .database import Base

class Tamano(Base):
    __tablename__ = "Tamano"
    id_tamano = Column(Integer, primary_key=True, index=True, autoincrement=True)
    nombre = Column(String(50), nullable=False)

class Proveedor(Base):
    __tablename__ = "Proveedor"
    id_proveedor = Column(Integer, primary_key=True, index=True, autoincrement=True)
    nombre = Column(String(100), nullable=False)
    telefono = Column(String(20))
    direccion = Column(String(255))

class Insumos(Base):
    __tablename__ = "Insumos"
    id_insumos = Column(Integer, primary_key=True, index=True, autoincrement=True)
    nombre = Column(String(100), nullable=False)
    cantidad = Column(Numeric(10, 2))
    id_proveedor = Column(Integer, ForeignKey("Proveedor.id_proveedor"))

class Producto(Base):
    __tablename__ = "Producto"
    id_producto = Column(Integer, primary_key=True, index=True, autoincrement=True)
    nombre = Column(String(100), nullable=False)
    precio_unit = Column(Numeric(10, 2), nullable=False)
    stock = Column(Integer, default=0)
    id_tamano = Column(Integer, ForeignKey("Tamano.id_tamano"))
    imagen_url = Column(Text, nullable=True)
    fecha_vencimiento = Column(Date, nullable=True)

class Cliente(Base):
    __tablename__ = "Cliente"
    id_cliente = Column(Integer, primary_key=True, index=True, autoincrement=True)
    nombre = Column(String(100), nullable=False)
    direccion = Column(String(255))
    telefono = Column(String(20))

class Pedido(Base):
    __tablename__ = "Pedido"
    id_pedido = Column(Integer, primary_key=True, index=True, autoincrement=True)
    id_cliente = Column(Integer, ForeignKey("Cliente.id_cliente"))
    total = Column(Numeric(10, 2), default=0.00)
    fecha_pedido = Column(DateTime, server_default=text('CURRENT_TIMESTAMP'))
    detalles = relationship("Detalle_Pedido", back_populates="pedido", lazy="joined")

class Detalle_Pedido(Base):
    __tablename__ = "Detalle_Pedido"
    id_pedido = Column(Integer, ForeignKey("Pedido.id_pedido"), primary_key=True)
    id_producto = Column(Integer, ForeignKey("Producto.id_producto"), primary_key=True)
    precio_unit = Column(Numeric(10, 2))
    cantidad = Column(Integer)
    pedido = relationship("Pedido", back_populates="detalles")