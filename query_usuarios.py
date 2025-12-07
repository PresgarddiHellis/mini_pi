#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Script para mostrar información de la BD de InfinityFree (sin conectarse)
Basado en: mini_pi_db_for_infinityfree.sql
"""

from datetime import datetime

# Datos de usuarios (del SQL de InfinityFree)
USUARIOS_DATA = [
    {'id': 1, 'username': 'admin', 'password': '123456789++', 'role': 'administrador', 'created_at': '2025-12-05'},
    {'id': 2, 'username': 'juan', 'password': 'juan123', 'role': 'vendedor', 'created_at': '2025-12-05'},
    {'id': 3, 'username': 'maria', 'password': 'maria123', 'role': 'vendedor', 'created_at': '2025-12-05'},
    {'id': 4, 'username': 'usuario1', 'password': 'user123', 'role': 'usuario', 'created_at': '2025-12-05'},
]

# Datos de productos
PRODUCTOS_DATA = [
    {'id': '1001', 'name': 'Camiseta Básica Negro', 'sku': 'SHIRT-BLK-001', 'qty': 5, 'price': 19.99, 'active': True},
    {'id': '1002', 'name': 'Jeans Premium Azul', 'sku': 'JEANS-BLUE-001', 'qty': 25, 'price': 59.99, 'active': True},
    {'id': '1003', 'name': 'Chaqueta Denim', 'sku': 'JACKET-DEN-001', 'qty': 12, 'price': 89.99, 'active': True},
    {'id': '1004', 'name': 'Sudadera Gris', 'sku': 'HOODIE-GRY-001', 'qty': 3, 'price': 45.99, 'active': True},
    {'id': '1005', 'name': 'Zapatillas Deportivas', 'sku': 'SHOES-SPORT-001', 'qty': 8, 'price': 79.99, 'active': True},
    {'id': '1006', 'name': 'Gorra Ajustable', 'sku': 'CAP-ADJ-001', 'qty': 15, 'price': 24.99, 'active': True},
    {'id': '1007', 'name': 'Medias Deportivas Pack', 'sku': 'SOCKS-PACK-001', 'qty': 50, 'price': 12.99, 'active': True},
    {'id': '1008', 'name': 'Bufanda De Lana', 'sku': 'SCARF-WOOL-001', 'qty': 20, 'price': 34.99, 'active': True},
    {'id': '1009', 'name': 'Cinturón Cuero', 'sku': 'BELT-LEATHER-001', 'qty': 10, 'price': 29.99, 'active': True},
    {'id': '1010', 'name': 'Gafas de Sol UV', 'sku': 'SUNGLASSES-UV', 'qty': 0, 'price': 49.99, 'active': False},
]

# Datos de ventas
VENTAS_DATA = [
    {'id': '2001', 'product_id': '1001', 'product_name': 'Camiseta Básica Negro', 'qty': 2, 'price': 19.99, 'total': 39.98, 'user_id': 2, 'username': 'juan'},
    {'id': '2002', 'product_id': '1002', 'product_name': 'Jeans Premium Azul', 'qty': 1, 'price': 59.99, 'total': 59.99, 'user_id': 2, 'username': 'juan'},
    {'id': '2003', 'product_id': '1003', 'product_name': 'Chaqueta Denim', 'qty': 1, 'price': 89.99, 'total': 89.99, 'user_id': 3, 'username': 'maria'},
    {'id': '2004', 'product_id': '1005', 'product_name': 'Zapatillas Deportivas', 'qty': 3, 'price': 79.99, 'total': 239.97, 'user_id': 2, 'username': 'juan'},
    {'id': '2005', 'product_id': '1006', 'product_name': 'Gorra Ajustable', 'qty': 5, 'price': 24.99, 'total': 124.95, 'user_id': 3, 'username': 'maria'},
]

def mostrar_tabla_usuarios():
    """Muestra información de la tabla users"""
    lista = USUARIOS_DATA
    
    print("=" * 80)
    print("TABLA: USUARIOS (users)")
    print("=" * 80)
    
    # 1. Tipo del primer elemento
    print("\n1. TIPO DE DATO DEL PRIMER ELEMENTO:")
    print(f"   print(type(lista[0]))")
    print(f"   Resultado: {type(lista[0])}")
    print()
    
    # 2. Lista completa
    print("2. LISTA COMPLETA:")
    print(f"   print(lista)")
    for i, usuario in enumerate(lista, 1):
        print(f"\n   Usuario {i}:")
        for clave, valor in usuario.items():
            print(f"      {clave}: {valor}")
    print()
    
    # 3. Una propiedad de cada elemento
    print("3. UNA PROPIEDAD DE CADA ELEMENTO (username):")
    for i, usuario in enumerate(lista, 1):
        username = usuario.get('username', 'N/A')
        print(f"   Usuario {i}: {username}")
    print()

def mostrar_tabla_productos():
    """Muestra información de la tabla products"""
    lista = PRODUCTOS_DATA
    
    print("\n" + "=" * 80)
    print("TABLA: PRODUCTOS (products)")
    print("=" * 80)
    
    # 1. Tipo del primer elemento
    print("\n1. TIPO DE DATO DEL PRIMER ELEMENTO:")
    print(f"   print(type(lista[0]))")
    print(f"   Resultado: {type(lista[0])}")
    print()
    
    # 2. Lista completa
    print("2. LISTA COMPLETA:")
    print(f"   print(lista)")
    for i, producto in enumerate(lista, 1):
        print(f"\n   Producto {i}:")
        for clave, valor in producto.items():
            print(f"      {clave}: {valor}")
    print()
    
    # 3. Una propiedad de cada elemento
    print("3. UNA PROPIEDAD DE CADA ELEMENTO (name):")
    for i, producto in enumerate(lista, 1):
        name = producto.get('name', 'N/A')
        print(f"   Producto {i}: {name}")
    print()

def mostrar_tabla_ventas():
    """Muestra información de la tabla sales"""
    lista = VENTAS_DATA
    
    print("\n" + "=" * 80)
    print("TABLA: VENTAS (sales)")
    print("=" * 80)
    
    # 1. Tipo del primer elemento
    print("\n1. TIPO DE DATO DEL PRIMER ELEMENTO:")
    print(f"   print(type(lista[0]))")
    print(f"   Resultado: {type(lista[0])}")
    print()
    
    # 2. Lista completa
    print("2. LISTA COMPLETA:")
    print(f"   print(lista)")
    for i, venta in enumerate(lista, 1):
        print(f"\n   Venta {i}:")
        for clave, valor in venta.items():
            print(f"      {clave}: {valor}")
    print()
    
    # 3. Una propiedad de cada elemento
    print("3. UNA PROPIEDAD DE CADA ELEMENTO (product_name):")
    for i, venta in enumerate(lista, 1):
        product_name = venta.get('product_name', 'N/A')
        print(f"   Venta {i}: {product_name}")
    print()

def main():
    """Función principal"""
    print("\n")
    print("╔" + "=" * 78 + "╗")
    print("║" + " DATOS DE LA BASE DE DATOS - INFINITYFREE (SIN CONECTARSE) ".center(78) + "║")
    print("╚" + "=" * 78 + "╝")
    
    mostrar_tabla_usuarios()
    mostrar_tabla_productos()
    mostrar_tabla_ventas()
    
    print("=" * 80)
    print("✓ Información de todas las tablas mostrada correctamente")
    print("=" * 80)
    print()

if __name__ == "__main__":
    main()
