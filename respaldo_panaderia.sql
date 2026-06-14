

CREATE DATABASE IF NOT EXISTS panaderia_dliz;
USE panaderia_dliz;

-- Desactivar temporalmente la revisión de llaves foráneas para evitar problemas al reestructurar
SET FOREIGN_KEY_CHECKS = 0;

DROP TABLE IF EXISTS detalle_pedido;
DROP TABLE IF EXISTS pedido;
DROP TABLE IF EXISTS producto_insumo;
DROP TABLE IF EXISTS producto;
DROP TABLE IF EXISTS insumos;
DROP TABLE IF EXISTS proveedor;
DROP TABLE IF EXISTS cliente;
DROP TABLE IF EXISTS usuario;

SET FOREIGN_KEY_CHECKS = 1;

-- 1. TABLA: USUARIO (Control de accesos y permisos)
CREATE TABLE usuario (
    id_usuario INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(50) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    rol VARCHAR(30) NOT NULL DEFAULT 'Empleado', -- Admin, Técnico, Empleado
    activo BOOLEAN NOT NULL DEFAULT TRUE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- 2. TABLA: PROVEEDOR
CREATE TABLE proveedor (
    id_proveedor INT AUTO_INCREMENT PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL,
    telefono VARCHAR(20) NULL,
    direccion VARCHAR(250) NULL,
    activo BOOLEAN NOT NULL DEFAULT TRUE,
    INDEX idx_proveedor_activo (activo)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- 3. TABLA: INSUMOS (Materia Prima)
CREATE TABLE insumos (
    id_insumos INT AUTO_INCREMENT PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL,
    cantidad DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    id_proveedor INT NOT NULL,
    CONSTRAINT FK_Prov_Ins FOREIGN KEY (id_proveedor) 
        REFERENCES proveedor (id_proveedor)
        ON DELETE RESTRICT 
        ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. TABLA: PRODUCTO (Panes, Repostería, etc.)
CREATE TABLE producto (
    id_producto INT AUTO_INCREMENT PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL,
    precio_venta DECIMAL(10,2) NOT NULL,
    stock_actual INT NOT NULL DEFAULT 0,
    activo BOOLEAN NOT NULL DEFAULT TRUE,
    INDEX idx_producto_activo (activo)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- 5. TABLA INTERMEDIA: PRODUCTO_INSUMO (Receta del Producto)
CREATE TABLE producto_insumo (
    id_producto INT NOT NULL,
    id_insumos INT NOT NULL,
    cantidad_necesaria DECIMAL(10,2) NOT NULL, -- Cuánto de este insumo lleva hacer 1 producto
    PRIMARY KEY (id_producto, id_insumos),
    CONSTRAINT FK_PI_Producto FOREIGN KEY (id_producto) REFERENCES producto (id_producto) ON DELETE CASCADE,
    CONSTRAINT FK_PI_Insumo FOREIGN KEY (id_insumos) REFERENCES insumos (id_insumos) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- 6. TABLA: CLIENTE
CREATE TABLE cliente (
    id_cliente INT AUTO_INCREMENT PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL,
    cedula VARCHAR(20) UNIQUE NULL,
    telefono VARCHAR(20) NULL,
    direccion VARCHAR(250) NULL,
    activo BOOLEAN NOT NULL DEFAULT TRUE,
    INDEX idx_cliente_activo (activo)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- 7. TABLA: PEDIDO / VENTA (Encabezado)
CREATE TABLE pedido (
    id_pedido INT AUTO_INCREMENT PRIMARY KEY,
    id_cliente INT NOT NULL,
    fecha_pedido DATETIME DEFAULT CURRENT_TIMESTAMP,
    total DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    estado VARCHAR(50) NOT NULL DEFAULT 'Pendiente',
    CONSTRAINT FK_Cli_Ped FOREIGN KEY (id_cliente) 
        REFERENCES cliente (id_cliente)
        ON DELETE RESTRICT 
        ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 8. TABLA: DETALLE_PEDIDO (Cuerpo de la factura)
CREATE TABLE detalle_pedido (
    id_detalle INT AUTO_INCREMENT PRIMARY KEY,
    id_pedido INT NOT NULL,
    id_producto INT NOT NULL,
    cantidad INT NOT NULL,
    precio_unitario DECIMAL(10,2) NOT NULL,
    subtotal DECIMAL(10,2) GENERATED ALWAYS AS (cantidad * precio_unitario) STORED,
    CONSTRAINT FK_Detalle_Pedido FOREIGN KEY (id_pedido) REFERENCES pedido (id_pedido) ON DELETE CASCADE,
    CONSTRAINT FK_Detalle_Producto FOREIGN KEY (id_producto) REFERENCES producto (id_producto) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


DELIMITER $$

-- TRIGGER: Actualiza automáticamente el stock del productos al vender
-- Descuenta del stock del producto la cantidad que el cliente compró
CREATE TRIGGER tg_actualizar_stock_producto_venta
AFTER INSERT ON detalle_pedido
FOR EACH ROW
BEGIN
    UPDATE producto 
    SET stock_actual = stock_actual - NEW.cantidad
    WHERE id_producto = NEW.id_producto;
END$$

-- TRIGGER: Descuenta Materia Prima (Insumos) en base a la receta del producto producido
-- Si agregas stock al inventario de "Producto Terminado" (ej. horneaste 20 panes),
-- este trigger descuenta la harina, azúcar, etc., de la tabla insumos según su receta.
CREATE TRIGGER tg_descontar_insumos_por_produccion
BEFORE UPDATE ON producto
FOR EACH ROW
BEGIN
    -- Validamos si el stock del producto está aumentando (se produjo/horneó más pan)
    IF NEW.stock_actual > OLD.stock_actual THEN
        BEGIN
            -- Declaración de variables para el cursor
            DECLARE v_insumo_id INT;
            DECLARE v_cant_necesaria DECIMAL(10,2);
            DECLARE v_diferencia INT;
            DECLARE fin INT DEFAULT 0;
            
            -- Cursor para recorrer los insumos que componen dicho producto
            DECLARE cur_receta CURSOR FOR 
                SELECT id_insumos, cantidad_necesaria 
                FROM producto_insumo 
                WHERE id_producto = NEW.id_producto;
                
            DECLARE CONTINUE HANDLER FOR NOT FOUND SET fin = 1;
            
            SET v_diferencia = NEW.stock_actual - OLD.stock_actual;
            
            OPEN cur_receta;
            
            bucle_receta: LOOP
                FETCH cur_receta INTO v_insumo_id, v_cant_necesaria;
                IF fin = 1 THEN
                    LEAVE bucle_receta;
                END IF;
                
                -- Restamos del inventario de insumos
                UPDATE insumos 
                SET cantidad = cantidad - (v_cant_necesaria * v_diferencia)
                WHERE id_insumos = v_insumo_id;
            END LOOP bucle_receta;
            
            CLOSE cur_receta;
        END;
    END IF;
END$$

DELIMITER ;