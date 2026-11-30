# Memoria técnica — Infraestructura DAW26IKF

## 1. Datos generales

| Parámetro | Valor |
|---|---|
| Proyecto | Infraestructura de servicios web distribuida |
| Identificador | DAW26IKF |
| Red privada | 10.28.3.0/24 |
| Máscara | 255.255.255.0 |
| Puerta de enlace | 10.28.3.1 |
| Hipervisor | Microsoft Hyper-V |
| Sistema de los nodos Linux | Ubuntu 22.04.1 Desktop |
| Servidor Windows | Windows Server 2022 Standard Core |

## 2. Objetivo del proyecto

El objetivo es desplegar una infraestructura virtualizada de cuatro nodos independientes, conectados mediante una red privada.

La infraestructura permitirá alojar una aplicación web desarrollada en PHP, disponer de dos servidores web diferentes, centralizar la base de datos y distribuir las peticiones mediante un balanceador de carga.

La arquitectura prevista es:

- **NODO1-LB:** servidor Linux con NGINX, reverse proxy, certificados HTTPS y balanceo de carga.
- **NODO2-LINUX:** servidor Ubuntu con Apache y PHP.
- **NODO3-WINDOWS:** servidor Windows Server 2022 Core con IIS y PHP.
- **NODO4-DATABASE:** servidor Ubuntu con MariaDB y servicios de resolución de nombres.

## 3. Entorno de virtualización

La infraestructura se ha desplegado sobre Microsoft Hyper-V.

### 3.1. Características del equipo físico

| Característica | Valor |
|---|---|
| Hipervisor | Hyper-V |
| Procesador | Intel Core i5-9600K |
| Procesadores lógicos | 6 |
| Memoria RAM | 20 GB |
| Espacio libre aproximado | 350 GB |
| Sistema anfitrión | Windows |

### 3.2. Configuración de red de Hyper-V

Se ha creado un conmutador virtual de tipo interno denominado `DAW26IKF-INT`.

El equipo físico utiliza la dirección `10.28.3.1/24` en el adaptador virtual asociado.

También se ha configurado un NAT denominado `DAW26IKF-NAT`, asociado a la red `10.28.3.0/24`, para proporcionar salida a Internet a las máquinas virtuales.

| Parámetro | Valor |
|---|---|
| Conmutador | DAW26IKF-INT |
| Tipo | Internal |
| Adaptador del host | vEthernet (DAW26IKF-INT) |
| IP del host | 10.28.3.1 |
| NAT | DAW26IKF-NAT |
| Red interna | 10.28.3.0/24 |

### 3.3. Distribución de direcciones IP

| Equipo | Dirección IP | Función |
|---|---|---|
| Equipo físico | 10.28.3.1 | Puerta de enlace y NAT |
| NODO1-LB | 10.28.3.10 | Balanceador |
| NODO2-LINUX | 10.28.3.20 | Apache y PHP |
| NODO3-WINDOWS | 10.28.3.30 | IIS y PHP |
| NODO4-DATABASE | 10.28.3.40 | MariaDB |

## 4. NODO3-WINDOWS

### 4.1. Instalación

Se ha creado una máquina virtual de segunda generación en Hyper-V con Windows Server 2022 Standard Core.

Se ha utilizado la imagen ISO proporcionada en el material de clase.

Configuración prevista y aplicada:

| Parámetro | Valor |
|---|---|
| Nombre | NODO3-WINDOWS |
| Sistema | Windows Server 2022 Standard Core |
| Generación | 2 |
| Memoria inicial | 4 GB |
| Procesadores virtuales | 2 |
| Disco virtual | 50 GB |
| Adaptador de red | DAW26IKF-INT |

### 4.2. Usuarios

Se ha creado el usuario local `DAW26IKF` y se ha comprobado que pertenece al grupo de administradores locales.

Se ha conservado la cuenta integrada de administrador.

### 4.3. Configuración de red

| Parámetro | Valor |
|---|---|
| Interfaz | Ethernet |
| Dirección IP | 10.28.3.30 |
| Máscara | /24 |
| Puerta de enlace | 10.28.3.1 |
| DNS configurado | 1.1.1.1 |

### 4.4. Firewall

Se ha mantenido activo el Firewall de Windows.

Se ha creado una regla específica para permitir solicitudes de eco ICMPv4 desde la red privada `10.28.3.0/24`.

Nombre de la regla:

`DAW26IKF - Permitir ping desde red privada`

No se ha desactivado el firewall general.

### 4.5. Comprobaciones

Se ha verificado:

- Comunicación entre el equipo físico y NODO3.
- Respuesta al ping de la puerta de enlace.
- Acceso a Internet mediante la dirección `1.1.1.1`.
- Resolución DNS de `google.com`.
- Conexión HTTPS al puerto 443.

La prueba `Test-NetConnection google.com -Port 443` devolvió `TcpTestSucceeded: True`.

**Estado:** sistema operativo instalado y configuración básica de red verificada. IIS y PHP están pendientes.

## 5. NODO2-LINUX

### 5.1. Instalación

Se ha creado una máquina virtual de segunda generación en Hyper-V utilizando Ubuntu 22.04.1 Desktop.

Configuración:

| Parámetro | Valor |
|---|---|
| Nombre | NODO2-LINUX |
| Sistema | Ubuntu 22.04.1 Desktop |
| Generación | 2 |
| Memoria inicial configurada | 2 GB |
| Procesadores virtuales | 2 |
| Disco virtual | 25 GB |
| Adaptador de red | DAW26IKF-INT |
| Usuario | daw26ikf |

Se ha habilitado Secure Boot utilizando la plantilla Microsoft UEFI Certificate Authority.

### 5.2. Configuración de red

Se ha configurado una dirección IP estática mediante Netplan.

Archivo de configuración:

`/etc/netplan/01-network-manager-all.yaml`

Contenido:

```yaml
# Configuracion de red NODO2-LINUX
network:
  version: 2
  renderer: NetworkManager
  ethernets:
    eth0:
      dhcp4: false
      addresses:
        - 10.28.3.20/24
      routes:
        - to: default
          via: 10.28.3.1
      nameservers:
        addresses:
          - 1.1.1.1
          - 8.8.8.8
```

Se ha aplicado la configuración mediante:

```bash
sudo netplan generate
sudo netplan apply
```

### 5.3. Comprobaciones de conectividad

Se han realizado las siguientes pruebas:

| Prueba | Resultado |
|---|---|
| Ping a 10.28.3.1 | Correcto |
| Ping a 1.1.1.1 | Correcto |
| Ping a google.com | Correcto |
| Pérdida de paquetes | 0 % |

La máquina virtual dispone de conectividad con el equipo físico y salida a Internet.

### 5.4. Instalación de Apache y PHP

Se han instalado los siguientes componentes:

- Apache2.
- PHP.
- libapache2-mod-php.
- php-mysql.
- Extensión mysqli.
- Extensión pdo_mysql.

Comando utilizado:

```bash
sudo apt update && sudo apt install -y apache2 php libapache2-mod-php php-mysql
```

Versiones verificadas:

| Componente | Versión |
|---|---|
| Apache | 2.4.52 |
| PHP | 8.1.2 |
| mysqli | Instalada |
| mysqlnd | Instalada |
| pdo_mysql | Instalada |

Se ha comprobado que Apache está activo y habilitado para iniciarse automáticamente.

### 5.5. Configuración de Apache

Se ha creado el archivo:

`/etc/apache2/conf-available/servername.conf`

Con el siguiente contenido:

```apache
ServerName NODO2-LINUX
```

Se ha habilitado mediante:

```bash
sudo a2enconf servername
```

Se ha comprobado la sintaxis mediante:

```bash
sudo apache2ctl configtest
```

Resultado:

`Syntax OK`

Posteriormente se ha recargado Apache:

```bash
sudo systemctl reload apache2
```

### 5.6. Pruebas de funcionamiento PHP

Se ha creado temporalmente un archivo `info.php` con la función `phpinfo()` para comprobar la ejecución de PHP.

Se ha accedido desde el equipo físico mediante:

`http://10.28.3.20/info.php`

La página mostró correctamente la versión PHP 8.1.2 y la información del servidor Apache.

Una vez comprobado el funcionamiento, se ha eliminado el archivo de diagnóstico.

### 5.7. Acceso desde el equipo físico

Se ha comprobado el acceso HTTP desde Windows a la dirección:

`http://10.28.3.20`

También se ha verificado la respuesta local de Apache mediante:

```bash
curl -I http://localhost
```

Resultado:

`HTTP/1.1 200 OK`

**Estado:** Ubuntu, Apache y PHP instalados y verificados. El servidor está preparado para alojar la aplicación CRUD.

## 6. Aplicación web y base de datos

La aplicación web se desarrollará en PHP y será desplegada en los dos servidores web.

La arquitectura prevista contempla:

- Aplicación PHP en NODO2-LINUX.
- Aplicación PHP en NODO3-WINDOWS.
- Base de datos centralizada en NODO4-DATABASE.
- Conexión desde ambos servidores web hacia MariaDB.

La aplicación deberá implementar las operaciones CRUD:

- Create: creación de registros.
- Read: consulta de registros.
- Update: modificación de registros.
- Delete: eliminación de registros.

La aplicación y la base de datos están pendientes de desarrollo e instalación.

## 7. Capturas de evidencias

Las capturas se almacenan en la carpeta `capturas/`, dentro del directorio principal del proyecto.

| Archivo | Evidencia |
|---|---|
| Fase01-HyperV.png | Entorno inicial de Hyper-V |
| Fase02_NODO3_Creacion.png | Creación de NODO3 |
| Fase02_NODO3_Instalador.png | Instalación de Windows Server |
| E06_Red_Privada_HyperV.png | Configuración de red privada y NAT |
| E07_NODO3_Conectividad_Internet.png | Conectividad de NODO3 |
| E09_NODO2_Instalacion.png | Instalación de Ubuntu en NODO2 |
| E10_NODO2_Red_IP_Fija.png | Configuración IP estática de NODO2 |
| E11_NODO2_Conectividad.png | Pruebas de conectividad de NODO2 |
| E12_NODO2_Apache_Windows.png | Acceso a Apache desde Windows |
| E13_NODO2_PHP_Funcionando.png | Ejecución de PHP desde Windows |

## 8. Trabajo pendiente

### NODO1-LB
- Crear máquina virtual.
- Instalar Linux.
- Configurar NGINX.
- Configurar reverse proxy.
- Configurar HTTPS y certificados.
- Configurar balanceo de carga ponderado.

### NODO2-LINUX
- Desarrollar y desplegar la aplicación CRUD.
- Configurar la conexión con MariaDB en NODO4.

### NODO3-WINDOWS
- Instalar y configurar IIS.
- Instalar PHP.
- Configurar FastCGI.
- Desplegar la misma aplicación CRUD.
- Configurar conexión con MariaDB.

### NODO4-DATABASE
- Crear máquina virtual.
- Instalar Ubuntu.
- Configurar IP estática 10.28.3.40.
- Instalar MariaDB.
- Crear base de datos y usuario de aplicación.
- Configurar acceso remoto restringido.
- Configurar resolución de nombres.

### Pruebas finales
- Comprobar conectividad entre los cuatro nodos.
- Comprobar operaciones CRUD desde ambos servidores web.
- Comprobar acceso mediante NGINX.
- Comprobar el balanceo de carga.
- Comprobar HTTPS.
- Documentar las pruebas y resultados finales.

---

**Fin de la memoria técnica — Documento en elaboración.**