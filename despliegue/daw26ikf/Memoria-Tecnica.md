# Memoria Técnica, Infraestructura Multicapa DAW26IKF

## Índice

- [Memoria Técnica, Infraestructura Multicapa DAW26IKF](#memoria-técnica-infraestructura-multicapa-daw26ikf)
  - [Índice](#índice)
  - [1. Introducción y objetivos](#1-introducción-y-objetivos)
  - [2. Planificación y diseño de la infraestructura](#2-planificación-y-diseño-de-la-infraestructura)
    - [2.1. Requisitos del entorno](#21-requisitos-del-entorno)
    - [2.2. Justificación del dimensionamiento](#22-justificación-del-dimensionamiento)
    - [2.3. Arquitectura lógica](#23-arquitectura-lógica)
    - [2.4. Diagrama de red](#24-diagrama-de-red)
    - [2.5. Direccionamiento y puertos](#25-direccionamiento-y-puertos)
  - [3. Preparación del host y configuración de Hyper-V](#3-preparación-del-host-y-configuración-de-hyper-v)
  - [4. Creación e instalación de las cuatro máquinas virtuales](#4-creación-e-instalación-de-las-cuatro-máquinas-virtuales)
    - [4.1. NODO1-LB](#41-nodo1-lb)
    - [4.2. NODO2-LINUX](#42-nodo2-linux)
    - [4.3. NODO3-WINDOWS](#43-nodo3-windows)
    - [4.4. NODO4-DATABASE](#44-nodo4-database)
  - [5. Configuración de red y resolución de nombres](#5-configuración-de-red-y-resolución-de-nombres)
  - [6. Configuración del nodo 4: base de datos centralizada](#6-configuración-del-nodo-4-base-de-datos-centralizada)
    - [6.1–6.3. Instalación, endurecimiento y escucha](#6163-instalación-endurecimiento-y-escucha)
    - [6.4–6.6. Firewall, esquema y persistencia](#6466-firewall-esquema-y-persistencia)
  - [7. Configuración del nodo 2: servidor web Linux](#7-configuración-del-nodo-2-servidor-web-linux)
  - [8. Configuración del nodo 3: servidor web Windows](#8-configuración-del-nodo-3-servidor-web-windows)
  - [9. Configuración del nodo 1: NGINX, proxy inverso y balanceador](#9-configuración-del-nodo-1-nginx-proxy-inverso-y-balanceador)
    - [9.1–9.2. Servicio y proxy](#9192-servicio-y-proxy)
    - [9.3–9.4. Pesos y trazabilidad](#9394-pesos-y-trazabilidad)
    - [9.5–9.6. HTTP, HTTPS y CA](#9596-http-https-y-ca)
    - [9.7–9.8. Hardening y validación](#9798-hardening-y-validación)
  - [10. Seguridad y segmentación](#10-seguridad-y-segmentación)
  - [11. Validación funcional de la aplicación CRUD](#11-validación-funcional-de-la-aplicación-crud)
    - [11.1. Crear y leer](#111-crear-y-leer)
    - [11.2. Actualizar](#112-actualizar)
    - [11.3. Eliminar](#113-eliminar)
  - [12. Pruebas de balanceo y trazabilidad](#12-pruebas-de-balanceo-y-trazabilidad)
  - [13. Alta disponibilidad y tolerancia a fallos](#13-alta-disponibilidad-y-tolerancia-a-fallos)
  - [14. Pruebas de seguridad](#14-pruebas-de-seguridad)
  - [15. Verificaciones finales](#15-verificaciones-finales)
  - [16. Conclusiones](#16-conclusiones)
  - [17. Anexos e inventario íntegro de capturas](#17-anexos-e-inventario-íntegro-de-capturas)
    - [17.1. Notas de reproducción de comandos](#171-notas-de-reproducción-de-comandos)
    - [17.2. Inventario de evidencias](#172-inventario-de-evidencias)
    - [17.3. Revisión final de evidencias E80–E98](#173-revisión-final-de-evidencias-e80e98)
    - [17.4. Contradicciones y limitaciones detectadas](#174-contradicciones-y-limitaciones-detectadas)

## 1. Introducción y objetivos

El proyecto separa en máquinas virtuales distintas la entrada web, dos servidores de aplicación heterogéneos y el almacenamiento relacional. Esta arquitectura multicapa reduce el acoplamiento: NGINX recibe las peticiones del cliente, los backends ejecutan PHP y MariaDB conserva los datos en un nodo dedicado. Los cuatro nodos pertenecen a la red privada `10.28.3.0/24`; la dirección `.1` corresponde al host y puerta de enlace, no a una VM.

La separación permite aplicar reglas de acceso por función, probar balanceo entre Apache/Linux e IIS/Windows y observar qué backend atendió una solicitud. Las pruebas buscan demostrar acceso HTTPS, redirección desde HTTP, operaciones CRUD sobre datos compartidos, aislamiento de servicios y continuidad del servicio web al apagar un backend. Una prueba de ping acredita alcance IP, no autorización TCP; una respuesta HTTP tampoco acredita por sí sola la confianza de la CA.

| Requisito | Estado auditado | Evidencia principal |
|---|---|---|
| Cuatro nodos y red Hyper-V | VERIFICADO en las capturas disponibles | E01–E03, E06, E08, E14, E33 |
| Direccionamiento previsto | PARCIALMENTE VERIFICADO; hay capturas por nodo, no una comprobación simultánea de los cuatro | E05, E10, E16, E29, E35 |
| Servicios MariaDB, Apache/PHP, IIS/PHP, NGINX | VERIFICADO funcionalmente en las capturas indicadas | E17–E31, E36–E37 |
| CRUD y base compartida | VERIFICADO: operaciones CRUD y persistencia aparecen en NODO2/NODO3; edición adicional durante caída de NODO2 | E23, E27–E28, E32, E53–E54, E63–E68, E84–E86, E95–E96 |
| HTTPS, CA y redirección | VERIFICADO con el alcance indicado en §9 | E39–E43, E73, E76 |
| Balanceo 3:1 y cabecera | VERIFICADO en la muestra: configuración 3:1 y nueve respuestas a NODO2 frente a tres a NODO3; alcance limitado a 12 peticiones | E38, E51, E61, E69–E70, E98 |
| Aislamiento HTTP de backends | PARCIALMENTE VERIFICADO: TCP 80 falla desde los orígenes probados; sin generalización a otros clientes | E46, E48–E49, E77, E93 |
| Restricción MariaDB a los dos backends | PARCIALMENTE VERIFICADO para reglas y orígenes probados; E93 comprueba puerto 80, no 3306 | E20–E21, E44, E57–E59, E78–E79 |
| Recuperación de backend | VERIFICADO para caídas individuales de NODO2 y NODO3; no se prueba caída múltiple | E52–E56, E62–E66, E94–E97 |
| Resolución del nombre interno | PARCIALMENTE VERIFICADO: `daw26ikf.test` resuelve hacia `.10` desde el cliente Windows capturado; distribución a todos los clientes pendiente | E42, E75 |

## 2. Planificación y diseño de la infraestructura

### 2.1. Requisitos del entorno

El host declarado en la documentación previa dispone de Intel Core i5-9600K, seis procesadores lógicos, 20 GB de RAM y unos 350 GB libres durante la planificación. Son datos declarados; E01 muestra información del host/Hyper-V, pero no acredita por sí sola el espacio libre. Cuatro VMs con 2 vCPU cada una representan una asignación virtual total de ocho vCPU sobre seis lógicos: son procesadores virtuales compartidos por el hipervisor, no seis núcleos físicos exclusivos ni una garantía de ejecución simultánea.

### 2.2. Justificación del dimensionamiento

| Máquina | CPU prevista | RAM inicial prevista | Disco previsto | Motivo |
|---|---:|---:|---:|---|
| NODO1-LB | 2 vCPU | 2 GB | 25 GB | NGINX y terminación TLS suelen requerir menos recursos que el servidor Windows. |
| NODO2-LINUX | 2 vCPU | 2 GB | 25 GB | Ubuntu, Apache y PHP con una aplicación de laboratorio de carga reducida. |
| NODO3-WINDOWS | 2 vCPU | 4 GB | 50 GB | Windows Server Core, IIS y PHP justifican más memoria y almacenamiento asignados. |
| NODO4-DATABASE | 2 vCPU | 2 GB | 25 GB | MariaDB centralizada para datos de prueba de volumen pequeño. |

La asignación es ajustada al equipo anfitrión y separa responsabilidades para evitar concentrar proxy, aplicación y base de datos en un único sistema. E82 confirma dos vCPU por VM, RAM inicial de 2 GB para NODO1/NODO2/NODO4 y 4 GB para NODO3, con memoria dinámica habilitada y máximos respectivos de 2/3/4/2 GB. Los discos configurados son 25/25/50/25 GB; los VHD son diferenciales y el espacio ocupado visible es 10,72/0,66/1,57/10,47 GB. El tamaño ocupado del archivo no se confunde con la capacidad configurada del disco virtual.

**Evidencia E82. Recursos configurados en las cuatro VMs.**  
![CPU, memoria dinámica y discos de las cuatro máquinas virtuales](capturas/E82_Recursos_Reales_Cuatro_VMs.png)

### 2.3. Arquitectura lógica

```mermaid
flowchart LR
  C[Cliente Windows] -->|HTTPS 443 / HTTP 80| LB[NODO1-LB · 10.28.3.10<br/>Ubuntu · NGINX · CA/TLS]
  LB -->|HTTP 80| A[NODO2-LINUX · 10.28.3.20<br/>Apache · PHP]
  LB -->|HTTP 80| B[NODO3-WINDOWS · 10.28.3.30<br/>IIS · PHP FastCGI]
  A -->|MariaDB TCP 3306| DB[NODO4-DATABASE · 10.28.3.40<br/>Ubuntu · MariaDB]
  B -->|MariaDB TCP 3306| DB
```

### 2.4. Diagrama de red

```mermaid
flowchart TB
  subgraph NET[Red privada 10.28.3.0/24 · conmutador interno Hyper-V]
    C[Cliente Windows / host] -->|Permitido: 80 y 443| LB[NODO1 · 10.28.3.10]
    C -.->|Bloqueado en pruebas: HTTP directo| A[NODO2 · 10.28.3.20]
    C -.->|Bloqueado en pruebas: HTTP directo| B[NODO3 · 10.28.3.30]
    C -.->|Bloqueado en prueba: TCP 80 (E93)| DB[NODO4 · 10.28.3.40]
    C -.->|Bloqueado en prueba: TCP 3306 (E78)| DB
    LB -->|Permitido TCP 80| A
    LB -->|Permitido TCP 80| B
    LB -.->|Bloqueado TCP 3306| DB
    A -->|Permitido TCP 3306| DB
    B -->|Permitido TCP 3306| DB
    GW[Host / gateway / NAT · 10.28.3.1] --- NET
  end
```

Las flechas discontinuas representan bloqueos observados en pruebas concretas, no una auditoría exhaustiva de todas las interfaces ni de todas las fuentes posibles. E77 y E78 prueban desde el host Windows; no bastan para afirmar el bloqueo desde cualquier cliente conectado a esa red.

### 2.5. Direccionamiento y puertos

| Origen | Destino | Puerto/protocolo | Función | Estado de evidencia |
|---|---|---|---|---|
| Cliente/host | NODO1 `.10` | 80/TCP | Redirección a HTTPS | Verificado en E43 |
| Cliente/host | NODO1 `.10` | 443/TCP | Aplicación HTTPS | Verificado en E41–E42, E76 |
| NODO1 `.10` | NODO2 `.20` | 80/TCP | Proxy inverso | Conexión permitida E45, E47 |
| NODO1 `.10` | NODO3 `.30` | 80/TCP | Proxy inverso | Conexión permitida E45, E50 |
| NODO2 `.20` | NODO4 `.40` | 3306/TCP | MariaDB | Permitido E24–E25, E58, E79 |
| NODO3 `.30` | NODO4 `.40` | 3306/TCP | MariaDB | Permitido E59, E79 |
| Host/cliente de prueba | NODO2/NODO3 | 80/TCP | Acceso directo HTTP | Fallido en los orígenes probados: E46, E49, E77, E93 |
| Host `.1` / NODO1 `.10` | NODO4 `.40` | 3306/TCP | Acceso directo a DB | Fallido desde los orígenes probados: E44, E57 y E78; E58 acredita acceso permitido desde NODO2 |
| Cliente de E93 | NODO4 `.40` | 80/TCP | Acceso directo HTTP | Fallido en E93; no acredita el estado de otros puertos |

## 3. Preparación del host y configuración de Hyper-V

E01 recoge comandos de PowerShell sobre conmutadores, host y máquinas virtuales; E06 muestra la configuración de red privada con `DAW26IKF-INT`, la interfaz del host y la salida a Internet/NAT. La configuración documentada asigna `10.28.3.1/24` al adaptador `vEthernet (DAW26IKF-INT)` y denomina `DAW26IKF-NAT` al NAT asociado a `10.28.3.0/24`. Un conmutador interno conecta VMs entre sí y con el host; NAT permite que la red privada inicie tráfico hacia redes externas usando el host como traductor. No convierte las VMs en equipos publicados directamente en Internet.

**Evidencia E01. Comprobación inicial del entorno Hyper-V.**  
![Comprobación inicial del entorno Hyper-V](capturas/E01_HyperV_Configuracion_Inicial.png)

*Descripción:* PowerShell presenta información del conmutador, del host y de las máquinas virtuales. *Validación:* acredita inspección inicial del entorno Hyper-V; no demuestra por sí sola todos los parámetros de las cuatro VMs.

**Evidencia E06. Red privada y salida de red del host.**  
![Red privada de Hyper-V](capturas/E06_Red_Privada_HyperV.png)

*Descripción:* se muestran adaptador/conmutador privado, dirección del host y pruebas relacionadas con conectividad/NAT. *Validación:* respalda la red `10.28.3.0/24` y la función de gateway; algunos comandos aparecen en una captura de consola, por lo que la transcripción exacta no se amplía más allá de lo legible.

## 4. Creación e instalación de las cuatro máquinas virtuales

### 4.1. NODO1-LB

E33 muestra la creación/configuración de NODO1 en Hyper-V con dos procesadores virtuales visibles y adaptador al conmutador de proyecto. E34 muestra la pantalla de inicio de sesión de Ubuntu con usuario `DAW26IKF`; E35 enseña direccionamiento de red de NODO1, incluida `.10`. E36 confirma la página de bienvenida de NGINX en `10.28.3.10`. El hostname y la cuenta de usuario son visibles en terminales de capturas posteriores. El tamaño final del disco y memoria inicial no se distinguen con certeza en la evidencia revisada.

**Evidencias E33–E35. Creación, instalación y red de NODO1.**  
![Creación de NODO1](capturas/E33_NODO1_Creacion.png)  
![Inicio de sesión de NODO1](capturas/E34_NODO1_Instalacion.png)  
![Dirección IP fija de NODO1](capturas/E35_NODO1_Red_IP_Fija.png)

*Validación:* secuencia de creación, instalación y direccionamiento. La pantalla de login sola no acredita la instalación completa, pero junto con la terminal y el servicio posterior acredita que el sistema arranca.

### 4.2. NODO2-LINUX

E08 presenta el panel de creación de NODO2 con dos vCPU visibles, adaptador `DAW26IKF-INT` y memoria asignada cercana a 2 GB. E09 muestra el inicio de sesión de Ubuntu. E10 y E11 registran dirección y conectividad. El usuario visible es `daw26ikf`; la IP prevista y observada es `10.28.3.20/24`.

**Evidencias E08–E11. Instalación y configuración inicial de NODO2.**  
![Creación de NODO2](capturas/E08_NODO2_Creacion_Maquina_Virtual.png)  
![Instalación de NODO2](capturas/E09_NODO2_Instalacion.png)  
![IP fija de NODO2](capturas/E10_NODO2_Red_IP_Fija.png)  
![Conectividad de NODO2](capturas/E11_NODO2_Conectividad.png)

### 4.3. NODO3-WINDOWS

E02 recoge la creación de la VM Windows con dos procesadores, 4096 MB visibles y disco virtual. E03 muestra el instalador de Windows Server. E04 muestra hostname `NODO3-WINDOWS` y el usuario personalizado `DAW26IKF` dentro del grupo local de administradores. E05 refleja interfaz y parámetros IP; E07 muestra salida a Internet y prueba TCP 443. E83 confirma Windows Server 2022 Standard Server Core, versión/build 10.0.20348; `DISM /Online /Get-CurrentEdition` muestra `ServerStandardCor`, salida truncada coherente con la edición instalada.

**Evidencia E83. Edición y tipo de instalación de Windows en NODO3.**  
![Windows Server 2022 Standard Server Core](capturas/E83_NODO3_Edicion_Windows_Server_Core.png)

**Evidencias E02–E05. Alta, instalación e identidad de NODO3.**  
![Creación de NODO3](capturas/E02_NODO3_Creacion_Maquina_Virtual.png)  
![Instalador de Windows Server](capturas/E03_NODO3_Instalacion_Windows_Server.png)  
![Identidad y usuario administrador](capturas/E04_NODO3_Identidad_Sistema.png)  
![Dirección IP de NODO3](capturas/E05_NODO3_Red_IP_Fija.png)

### 4.4. NODO4-DATABASE

E14 muestra creación de VM y adaptador de red del proyecto; E15 la pantalla de inicio de sesión Ubuntu; E16 los parámetros de red con IP `.40`. Las capturas posteriores identifican el equipo como `NODO4-DATABASE` y usuario `daw26ikf`. E82 consolida los recursos configurados de esta VM junto a los otros tres nodos.

**Evidencias E14–E16. Creación, arranque y direccionamiento de NODO4.**  
![Creación de NODO4](capturas/E14_NODO4_Creacion.png)  
![Instalación de NODO4](capturas/E15_NODO4_Instalacion.png)  
![IP fija de NODO4](capturas/E16_NODO4_Red_IP_Fija.png)

## 5. Configuración de red y resolución de nombres

La red usa máscara `255.255.255.0` (`/24`), con `.1` para el host/gateway y `.10`, `.20`, `.30`, `.40` para los nodos. E81 muestra que el cliente Windows resuelve `daw26ikf.test` mediante una entrada de `hosts` hacia `10.28.3.10`; esto no acredita distribución central ni la resolución en todos los nodos. E87 muestra en NODO2 el Netplan activo `/etc/netplan/01-network-manager-all.yaml`, dirección `.20/24`, ruta por `.1` y resolutores `1.1.1.1` y `8.8.8.8`, además del estado de `resolvectl`. No se afirma que se haya instalado Active Directory.

**Evidencias E75 y E81. Resolución del dominio hacia el balanceador.**  
![Resolución del nombre interno](capturas/E75_PRUEBA_Resolucion_Nombres_Balanceador.png)  
![Método hosts y resolución en Windows](capturas/E81_Nombres_Dominio_Metodo_Resolucion.png)  
![Configuración Netplan y DNS de NODO2](capturas/E87_NODO2_Netplan_DNS.png)

*Validación:* E81 identifica el mecanismo local `hosts` y la resolución a `.10` en ese cliente; E87 documenta la configuración DNS de NODO2, independiente del nombre interno. No se demuestra una resolución central ni uniforme en toda la red.

## 6. Configuración del nodo 4: base de datos centralizada

### 6.1–6.3. Instalación, endurecimiento y escucha

E17 recoge la instalación de MariaDB; E18 muestra comprobaciones de seguridad inicial (incluida la configuración local de MariaDB), y E19 presenta estado/escucha del servicio en red. La captura de E19 indica escucha en el puerto 3306 en la interfaz de red, necesaria para conexiones remotas. La evidencia disponible no permite afirmar de manera independiente que se hayan ejecutado todas las acciones de `mariadb-secure-installation` (eliminar usuarios anónimos, desactivar el acceso remoto de root, quitar la base de prueba y recargar privilegios). Estas medidas quedan parcialmente acreditadas por la configuración visible; no se aporta una comprobación completa de cada acción.

### 6.4–6.6. Firewall, esquema y persistencia

E20 muestra reglas UFW para el puerto 3306 desde `10.28.3.20` y `10.28.3.30`, con política entrante restrictiva. E21 es evidencia histórica de grants, pero no se incrusta por su exposición de hash; E88 también muestra un hash. E91 es la captura saneada: consulta de `information_schema.SCHEMA_PRIVILEGES` muestra únicamente `DELETE`, `INSERT`, `SELECT` y `UPDATE` sobre `daw26ikf_db` para las cuentas de `.20` y `.30`, ocho filas en total, sin hashes. E22 contiene la estructura de `alumnos`; se observan `id`, `nombre`, `email` y `fecha_alta`. E23 muestra datos de prueba, entre ellos Ana García y Luis Martín, y consulta de filas. La base declarada es `daw26ikf_db`. E24–E25 prueban conexión desde NODO2 y consulta. E58, E59 y E79 son pruebas adicionales desde los backends; E78 demuestra fallo TCP 3306 desde el host.

No se reproducen contraseñas ni hashes/credenciales. E91 confirma los privilegios mínimos de CRUD en ambos hosts mediante `information_schema`; la captura no revela hash de autenticación. E96 aporta además una consulta sobre el registro ID 24 en NODO4 mientras NODO2 está apagado, confirmando la persistencia del cambio efectuado a través de NODO3.

**Evidencias E17–E23. MariaDB, reglas de acceso y datos.**  
![Instalación de MariaDB](capturas/E17_NODO4_MariaDB_Instalacion.png)  
![Configuración de seguridad de MariaDB](capturas/E18_NODO4_MariaDB_Seguridad.png)  
![Escucha de MariaDB](capturas/E19_NODO4_MariaDB_Red.png)  
![Firewall de NODO4](capturas/E20_NODO4_Firewall.png)  
**Evidencia E91. Privilegios mínimos de MariaDB sin hashes.**  
![Permisos CRUD limitados a los dos backends](capturas/E91_NODO4_Minimos_Privilegios_Sin_Hash.png)  
![Tabla alumnos](capturas/E22_NODO4_DB_Tabla_Alumnos.png)  
![Datos de prueba](capturas/E23_NODO4_DB_Datos_Prueba.png)

*Validación:* la secuencia demuestra instalación, escucha, filtrado por origen, esquema y filas de prueba. E20 y E21 son configuración, mientras que E24–E25 y E58–E59 aportan las pruebas de conexión/consulta.

## 7. Configuración del nodo 2: servidor web Linux

E12 muestra la página por defecto de Apache accedida desde Windows; E13 presenta `phpinfo()` de PHP 8.1.2. E26 muestra una página de prueba que confirma conexión PHP–MariaDB. E24–E25 respaldan conectividad TCP y consulta desde NODO2. La memoria anterior enumera Apache 2.4.52, PHP 8.1.2, `mysqli`, `mysqlnd` y `pdo_mysql`; las capturas visuales confirman PHP y Apache, pero no todos los módulos/versiones de forma igualmente legible. La prueba `phpinfo()` fue temporal; no se debe dejar publicada en producción.

E27 y E28 muestran la aplicación web de gestión y una acción de eliminación en la interfaz. E32, en cambio, muestra listado servido por NODO3. La evidencia no incluye el código fuente del CRUD, por lo que no es posible auditar consultas preparadas, validación de campos, escape HTML, protección CSRF ni tratamiento de errores. Tampoco se reproduce aquí configuración de conexión con secretos.

**Evidencias E12–E13 y E26–E28. Apache, PHP, conexión y aplicación.**  
![Apache accesible desde Windows](capturas/E12_NODO2_Apache_Windows.png)  
![PHP en NODO2](capturas/E13_NODO2_PHP_Funcionando.png)  
![Conexión PHP con MariaDB](capturas/E26_NODO2_PHP_MariaDB.png)  
![Listado de alumnos](capturas/E27_NODO2_CRUD_Listado.png)  
![Eliminación desde el CRUD](capturas/E28_NODO2_CRUD_Eliminar.png)

El acceso HTTP desde el cliente a `.20` falla en E46/E77, mientras el acceso desde `.10` funciona en E47. Esto apoya el aislamiento observado. La regla de firewall del host Linux no aparece con el mismo detalle que la de Windows; la prueba negativa es válida para ese origen/instante, no prueba ausencia de otros caminos de acceso.

## 8. Configuración del nodo 3: servidor web Windows

E30 muestra la página de bienvenida de IIS; E31 muestra `phpinfo()` e identifica PHP 8.2.12 bajo IIS/FastCGI en Windows Server. E32 presenta la aplicación CRUD y su listado. E84–E86 documentan alta, edición y eliminación atendidas por `NODO3-WINDOWS`, con comprobaciones del estado del registro en NODO4. E48 enseña configuración de firewall HTTP que limita el origen a NODO1; E49 muestra `Test-NetConnection 10.28.3.30 -Port 80` fallido desde el host y E50 una conexión permitida desde NODO1. E59 confirma el acceso MariaDB desde NODO3.

**Evidencias E29–E32. Red, IIS, PHP FastCGI y aplicación.**  
![Conectividad de NODO3](capturas/E29_NODO3_Red_Conectividad.png)  
![IIS en funcionamiento](capturas/E30_NODO3_IIS_Funcionando.png)  
![PHP mediante FastCGI](capturas/E31_NODO3_PHP_FastCGI.png)  
![CRUD en NODO3](capturas/E32_NODO3_CRUD_Listado.png)

**Evidencias E84–E86. Operaciones CRUD atendidas por NODO3.**  
![Alta persistida](capturas/E84_NODO3_CRUD_Alta.png)  
![Edición persistida](capturas/E85_NODO3_CRUD_Edicion.png)  
![Eliminación verificada](capturas/E86_NODO3_CRUD_Eliminacion.png)

La diferencia de versión PHP frente a NODO2 (8.2.12 frente a 8.1.2) es real y puede afectar compatibilidad; las operaciones observadas indican que la aplicación básica funciona en ambos. No se dispone de una comparación automatizada de todo el comportamiento ni del código desplegado para demostrar igualdad byte a byte.

## 9. Configuración del nodo 1: NGINX, proxy inverso y balanceador

### 9.1–9.2. Servicio y proxy

E36 muestra NGINX activo en `.10`. E37 registra validación de sintaxis con `nginx -t`, habilitación del sitio y recarga del servicio. El proxy inverso recibe solicitudes del cliente y las reenvía al grupo `upstream` de los dos backends mediante HTTP en el puerto 80.

### 9.3–9.4. Pesos y trazabilidad

E38 y E69 muestran `NODO2` con `weight=3` y `NODO3` con `weight=1`. Es una proporción configurada 3:1: bajo suficientes peticiones y condiciones comparables se espera más tráfico en NODO2, no necesariamente una secuencia exacta de tres respuestas y luego una. E51, E61 y E70 contienen respuestas con `X-Backend-Server`, incluyendo `.20` y `.30`, y configuración/log de NGINX. E98 registra 12 peticiones consecutivas: nueve respuestas de `.20` y tres de `.30` (75 %/25 %), coincidentes con la ponderación configurada. La muestra acredita ese resultado en la prueba capturada, pero no una distribución estadística sostenida en otras ventanas de tráfico.

### 9.5–9.6. HTTP, HTTPS y CA

E39 muestra creación de CA/certificados con OpenSSL; E40 y E73 muestran certificado de servidor para `daw26ikf.test` y datos del sujeto/emisor. E42 muestra navegador accediendo al dominio con confianza en la CA en el cliente mostrado. E43 presenta respuesta HTTP 301 hacia HTTPS. E76 muestra respuesta HTTPS 200, pero usa `--ssl-no-revoke` y no comprueba revocación. E89 muestra la URI CDP incluida en el certificado; E90 acredita que la CRL publicada en `/pki/daw26ikf-ca.crl` responde HTTP 200 con tipo `application/pkix-crl` y fechas de validez. E92 ejecuta `certutil -urlfetch -verify` sobre el certificado del dominio: la descarga de la CRL base indicada por el CDP concluye correctamente, aparece `CertUtil: -verify command completed successfully` y se informa que la comprobación de revocación del certificado final fue correcta. Esto verifica el certificado y la CRL en el cliente mostrado y momento de la captura; no se generaliza a clientes no configurados.

La CA raíz firma/confirma la cadena de confianza; el certificado de servidor identifica el nombre `daw26ikf.test` y se presenta durante TLS. La clave privada se conserva fuera de este documento. El periodo de validez no se transcribe por no resultar legible con suficiente precisión.

### 9.7–9.8. Hardening y validación

E70–E71 muestran configuración NGINX y validación/escucha de puertos; E72 muestra NGINX habilitado al arranque. E80 confirma `server_tokens off`: la respuesta muestra `Server: nginx` sin versión tanto en HTTP como HTTPS, con `X-Backend-Server` conservada. E80 valida las rutas capturadas, no todas las rutas posibles ni todas las cabeceras PHP. E40–E43 y E89–E92 documentan certificado, HTTPS, redirección y revocación.

**Evidencias E36–E43 y E69–E73. Proxy, configuración, TLS y redirección.**  
![NGINX instalado](capturas/E36_NODO1_NGINX_Funcionando.png)  
![Configuración del proxy inverso](capturas/E37_NODO1_NGINX_Proxy_Balanceador.png)  
![Balanceo ponderado](capturas/E38_NODO1_Balanceo_Ponderado.png)  
![Creación de CA](capturas/E39_NODO1_CA_Certificado_Raiz.png)  
![Certificado HTTPS](capturas/E40_NODO1_Certificado_HTTPS.png)  
![Prueba HTTPS con balanceo](capturas/E41_NODO1_HTTPS_Balanceo.png)  
![Confianza de CA en el cliente](capturas/E42_NODO1_HTTPS_Confianza_CA.png)  
![Redirección HTTP a HTTPS](capturas/E43_NODO1_Redireccion_HTTP_HTTPS.png)  
![Parámetros de peso](capturas/E69_NODO1_Configuracion_Balanceo_Ponderado.png)  
![Configuración NGINX consolidada](capturas/E70_NODO1_Configuracion_Completa_NGINX.png)  
![Validación y puertos NGINX](capturas/E71_NODO1_NGINX_Validacion_y_Puertos.png)  
![Arranque automático NGINX](capturas/E72_NODO1_NGINX_Arranque_Automatico.png)  
![Certificado presentado por NGINX](capturas/E73_NODO1_Certificado_HTTPS.png)  
![Ocultación de versión NGINX](capturas/E80_NODO1_Ocultacion_Version_NGINX.png)  
![HTTPS y punto de distribución CRL](capturas/E89_HTTPS_Revocacion_CRL.png)  
![CRL publicada por HTTP](capturas/E90_NODO1_CRL_Publicacion_HTTP.png)  
![Comprobación de revocación de certificado](capturas/E92_NODO1_Verificacion_Revocacion_CRL.png)

## 10. Seguridad y segmentación

El diseño sitúa NODO1 como punto de entrada web, limita el acceso HTTP a los backends desde `.10` según las reglas observadas y restringe MariaDB a las IP de aplicación en la configuración examinada. E93 documenta desde el cliente de prueba fallos de conexión TCP a NODO2:80, NODO3:80 y NODO4:80, además de una respuesta HTTPS 200 a través de NODO1 con `X-Backend-Server` que identifica ambos backends. Para el puerto MariaDB, E78 acredita un fallo TCP 3306 desde el host Windows (`10.28.3.1`), y E44/E57 desde NODO1; E93 no prueba el puerto 3306. Estos resultados no se extrapolan a otros orígenes, redes o puertos. Una regla visible no equivale por sí sola a una prueba y una conexión fallida solo acredita el origen y destino examinados.

| Control | Evidencia | Interpretación |
|---|---|---|
| HTTP desde NODO1 a NODO2 | E45, E47 | Conexión TCP permitida. |
| HTTP desde NODO1 a NODO3 | E45, E50, E65 | Conexión TCP permitida. |
| HTTP directo a NODO2/NODO3 desde host o cliente de prueba | E46, E49, E77, E93 | TCP 80 falla desde los orígenes mostrados; E93 también registra el fallo a NODO4:80. Alcance limitado a esos orígenes. |
| Regla IIS/Windows limitada a `.10` | E48 | Configuración visible de firewall para HTTP. |
| MariaDB desde NODO2/NODO3 | E24–E25, E58–E59, E79 | Conexión/consulta permitida desde backends. |
| MariaDB desde NODO1 | E44, E57 | TCP 3306 falla desde el balanceador. |
| MariaDB desde host Windows | E78 | TCP 3306 falla aunque ping responde. |
| Restricciones de usuario DB | E20, E91 | Firewall y grants CRUD acotan acceso a los dos backends; E91 no expone hashes. |

El acceso de administración (SSH/RDP) no se documenta mediante un inventario de reglas ni una prueba completa. No se afirma que esos planos estén aislados. Tampoco se ha demostrado desde todos los clientes posibles que `.20`, `.30` o `.40` resulten inaccesibles; las pruebas cubren host Windows y balanceador para los orígenes indicados.

## 11. Validación funcional de la aplicación CRUD

La aplicación se sirve en `/crud/` a través del dominio y del proxy. El navegador identifica servidor, base de datos y filas. E84–E86 identifican explícitamente NODO3 en las respuestas de alta, edición y eliminación, y acompañan las comprobaciones correspondientes en NODO4; E27–E28 y E63–E68 documentan operaciones adicionales, aunque algunas no identifican el backend que atendió.

### 11.1. Crear y leer

E27 muestra el listado de alumnos y formulario, con `NODO2-LINUX` indicado como servidor. E63 muestra alta de un alumno mientras NODO3 está apagado; E84 confirma alta atendida por NODO3 y la fila correspondiente en NODO4. E23/E54/E64 muestran consultas de la base de datos para verificar filas y persistencia; E64 incluye un error previo de tabla singular y luego una consulta correcta sobre `alumnos`. La URL visible de aplicación es `/crud/`.

### 11.2. Actualizar

E67 muestra una edición adicional. E85 identifica NODO3 como servidor y muestra el valor actualizado en la consulta de NODO4, acreditando la operación y persistencia de esa edición. E95 documenta otra edición, del alumno ID 24 a `Alta Disponibilidad - HA` con el email `disponible@example.com`, atendida por NODO3-WINDOWS mientras NODO2-LINUX está apagado; E96 confirma el mismo resultado mediante consulta SQL en NODO4.

### 11.3. Eliminar

E28 muestra diálogo de confirmación y E68 un resultado de eliminación adicional. E86 identifica NODO3 y la consulta de NODO4 ya no contiene el registro eliminado, acreditando el resultado persistente de la operación.

**Evidencias CRUD.**  
![Listado CRUD en NODO2](capturas/E27_NODO2_CRUD_Listado.png)  
![Confirmación de eliminación](capturas/E28_NODO2_CRUD_Eliminar.png)  
![Listado CRUD en NODO3](capturas/E32_NODO3_CRUD_Listado.png)  
![Edición de alumno](capturas/E67_CRUD_Edicion_Alumno.png)  
![Eliminación de alumno](capturas/E68_CRUD_Eliminacion_Alumno.png)
![CRUD completo atendido por NODO3](capturas/E84_NODO3_CRUD_Alta.png)

No se pudo inspeccionar el código fuente del proyecto porque no hay archivos de aplicación visibles en la raíz del material proporcionado, solo memoria y capturas. Por tanto, consultas preparadas, validación de entradas, protección CSRF y equivalencia exacta del código desplegado quedan pendientes de evidencia.

## 12. Pruebas de balanceo y trazabilidad

E51 muestra peticiones repetidas y valores de `X-Backend-Server` correspondientes a `.20` y `.30`; E61 y E76 aportan comprobaciones adicionales. E38/E69 acreditan la configuración de pesos 3:1. En E98, 12 peticiones consecutivas producen nueve respuestas de NODO2 (`10.28.3.20:80`) y tres de NODO3 (`10.28.3.30:80`), un reparto observado de 75 %/25 % coincidente con los pesos. Este resultado corresponde a la muestra capturada y no constituye una garantía de la misma proporción en toda ventana de tráfico; el algoritmo pondera solicitudes y la distribución puede variar según la cantidad de peticiones, las conexiones y el estado de los upstreams.

**Evidencia E98. Distribución observada tras la recuperación de NODO2.**
![Doce respuestas con distribución observada 9:3](capturas/E98_Balanceo_Recuperacion_Distribucion_3a1.png)

## 13. Alta disponibilidad y tolerancia a fallos

Las pruebas cubren dos escenarios separados de indisponibilidad de backend. En las pruebas anteriores, E52–E66 documentan la caída y recuperación de NODO3 con NODO2 y NODO4 operativos. Para la prueba nueva, el estado inicial de la topología contempla NODO1, NODO2, NODO3 y NODO4 operativos; E94 registra el estado posterior al apagado de NODO2-LINUX, la continuidad a través de NODO1 y la atención por NODO3-WINDOWS. E95 documenta la edición CRUD durante la incidencia, E96 la persistencia en NODO4, E97 la recuperación de NODO2 y E98 su participación posterior en el balanceador.

En E94, la consola de Hyper-V muestra NODO2-LINUX desconectado y una petición HTTPS a `/crud/` responde HTTP 200 con `X-Backend-Server: 10.28.3.30:80`. E95 acredita una edición CRUD durante esa caída: el alumno ID 24 queda con nombre `Alta Disponibilidad - HA` y email `disponible@example.com`, con NODO3-WINDOWS identificado como servidor. E96 muestra en NODO4-DATABASE una consulta SQL que confirma esos valores mientras NODO2 continúa apagado. Así se acreditan por separado la continuidad de servicio y la persistencia en la base de datos activa.

E97 muestra que, tras iniciar NODO2, el acceso HTTPS vuelve a responder HTTP 200 y `X-Backend-Server` identifica `10.28.3.20:80`, acreditando la recuperación y la disponibilidad del backend. E98 comprueba el reparto posterior mediante 12 peticiones: nueve respuestas de NODO2 y tres de NODO3 (75 %/25 %), coincidentes en esa muestra con los pesos 3:1 configurados.

Estas pruebas acreditan la caída individual de cada backend en momentos separados. No se ha probado la caída simultánea de varios nodos, ni la tolerancia a fallos de NODO1-LB o NODO4-DATABASE; ambos permanecen como componentes únicos. En las pruebas de caída de backend, NODO1 y NODO4 permanecen operativos.

**Evidencias de alta disponibilidad de NODO2.**

![NODO2 apagado y HTTPS atendido por NODO3](capturas/E94_Alta_Disponibilidad_Caida_NODO2.png)

![Edición CRUD con NODO2 apagado](capturas/E95_Alta_Disponibilidad_CRUD_NODO3.png)

![Persistencia SQL en NODO4 con NODO2 apagado](capturas/E96_Alta_Disponibilidad_Persistencia_MariaDB.png)

![NODO2 recuperado y respuesta HTTPS 200](capturas/E97_Alta_Disponibilidad_Recuperacion_NODO2.png)

**Evidencias previas de caída y recuperación de NODO3.**
![Tolerancia de fallos con NODO3 apagado](capturas/E52_NODO1_Tolerancia_Fallos_NODO3.png)  
![CRUD durante caída de NODO3](capturas/E53_CRUD_Operacion_Con_NODO3_Apagado.png)  
![Persistencia en NODO4](capturas/E54_NODO4_Persistencia_Datos_Alta_Disponibilidad.png)  
![Recuperación de NODO3](capturas/E55_NODO1_Recuperacion_NODO3.png)  
![Balanceo restaurado](capturas/E56_NODO1_Balanceo_Restaurado.png)  
![Prueba adicional de recuperación](capturas/E65_Recuperacion_NODO3.png)  
![Participación restaurada en balanceo](capturas/E66_Balanceo_Recuperacion_NODO3.png)

## 14. Pruebas de seguridad

| Origen | Destino/servicio | Resultado capturado | Evidencia y límite |
|---|---|---|---|
| Host/cliente de prueba | NODO2:80 | Fallo TCP observado | E46, E77, E93; la fuente indicada varía según la fila de E93 |
| Host/cliente de prueba | NODO3:80 | Fallo TCP observado | E49, E77, E93; E48 muestra regla de firewall |
| Host Windows (10.28.3.1) | NODO4:80 | Fallo TCP observado | E93; esta captura no prueba el puerto 3306 |
| Host Windows (10.28.3.1) | NODO4:3306 | Fallo TCP observado | E78; ping responde pero `TcpTestSucceeded: False` |
| NODO1 | NODO2:80 | Permitido | E45, E47 (`nc`) |
| NODO1 | NODO3:80 | Permitido | E45, E50, E65 (`nc`) |
| NODO2 | NODO4:3306 | Permitido | E24–E25, E58, E79 (`nc`/cliente MariaDB) |
| NODO3 | NODO4:3306 | Permitido | E59, E79 (`Test-NetConnection`/conexión) |
| NODO1 | NODO4:3306 | Bloqueado | E44, E57 (`nc` con timeout) |

E93 añade una comprobación desde el cliente mostrado: fallan las conexiones TCP directas a los puertos HTTP de NODO2 y NODO3 y al puerto 80 de NODO4; la captura presenta las direcciones de origen utilizadas, que no son idénticas en todas las filas. El acceso HTTPS mediante NODO1 devuelve HTTP 200 y `X-Backend-Server` incluye ambos backends. Esta evidencia no comprueba el puerto 3306. E78 es una prueba separada de TCP 3306 desde el host Windows (`10.28.3.1`), y E44/E57 registran fallos desde NODO1, por lo que la conclusión sobre MariaDB se limita a esos orígenes.

**Evidencia E93. Acceso directo HTTP y acceso HTTPS mediante NODO1.**
![Fallos TCP directos en puertos 80 y HTTPS 200 con cabecera de ambos backends](capturas/E93_Prueba_Seguridad_Acceso_Directo.png)

Los comandos visibles emplean `Test-NetConnection` para probar conexión TCP desde Windows, `nc -zv` para conexión TCP desde Linux y `curl` para peticiones HTTP(S). `PingSucceeded: True` junto con `TcpTestSucceeded: False` en E49/E78 ilustra que ICMP responde aunque el servicio TCP esté filtrado. La prueba de NODO3 a DB en E59 es positiva; no debe confundirse con E78, cuyo origen es Windows cliente.

## 15. Verificaciones finales

| Requisito | Nodo | Evidencia | Resultado |
|---|---|---|---|
| Personalización/identidad | VMs | E04, E34, E74 | PARCIALMENTE VERIFICADO: usuario admin y nombres visibles; identidad de todos no aparece en una captura única. |
| Direccionamiento | Todos | E05, E10, E16, E29, E35 | PARCIALMENTE VERIFICADO mediante capturas individuales. |
| Cuatro nodos | Hyper-V | E01–E03, E08, E14, E33 | VERIFICADO en las capturas de creación/configuración. |
| Balanceador Linux | NODO1 | E36–E37, E70–E72 | VERIFICADO. |
| HTTPS, CA y revocación | NODO1/cliente | E39–E42, E73, E76, E89–E92 | VERIFICADO en el cliente capturado; E92 confirma descarga de CRL y validación correcta del certificado. |
| Redirección HTTP/HTTPS | NODO1 | E43 | VERIFICADO: 301 hacia HTTPS. |
| Balanceo ponderado | NODO1 | E38, E51, E69, E98 | VERIFICADO en la muestra: configuración 3:1 y reparto 9:3 (75 %/25 %) en 12 peticiones; el resultado no garantiza la misma proporción en toda ventana de tráfico. |
| `X-Backend-Server` | NODO1 | E51, E61, E76, E93 | VERIFICADO en las respuestas observadas. |
| Ocultación de versión NGINX | NODO1 | E80 | VERIFICADO en HTTP/HTTPS observado; permanece `Server: nginx` sin versión. |
| Apache y PHP | NODO2 | E12–E13, E26 | VERIFICADO funcionalmente; módulos no todos confirmados. |
| IIS y PHP FastCGI | NODO3 | E30–E31 | VERIFICADO. |
| CRUD en ambos backends | NODO2/NODO3 | E27–E28, E32, E67–E68, E84–E86, E95–E96 | VERIFICADO: alta, edición y eliminación en ambos backends, con comprobaciones en NODO4; E95–E96 añaden edición/persistencia durante la caída de NODO2. |
| MariaDB y privilegios mínimos | NODO4 | E17–E25, E88, E91 | VERIFICADO para los permisos CRUD visibles de `.20` y `.30` en E91; E88 se conserva sin incluir por exponer un hash. |
| Aislamiento HTTP de backends | NODO2/NODO3 | E46–E50, E77, E93 | PARCIALMENTE VERIFICADO: TCP 80 directo falla desde los clientes probados y el acceso HTTPS por NODO1 funciona; no se generaliza a otros orígenes. |
| Restricción de acceso a MariaDB | NODO4 | E20–E21, E44, E57–E59, E78–E79 | PARCIALMENTE VERIFICADO: reglas y pruebas positivas/negativas para los orígenes indicados; E93 no comprueba TCP 3306. |
| Alta disponibilidad de backends | NODO2/NODO3/NODO4 | E52–E56, E62–E66, E94–E97 | VERIFICADO para la caída y recuperación individual de NODO2 y NODO3; no se prueba caída múltiple y NODO1/NODO4 permanecen activos. |
| Persistencia de datos | NODO4 | E23, E54, E64, E96 | VERIFICADO mediante consultas SQL; E64 contiene un error previo de nombre de tabla, seguido por una consulta correcta. |
| Resolución de nombres | Cliente/NODO1 | E42, E75, E81, E87 | PARCIALMENTE VERIFICADO: `hosts` resuelve en el cliente Windows y DNS está configurado en NODO2; no se demuestra distribución general. |
| Publicación y verificación de CRL | NODO1/cliente | E89–E92 | VERIFICADO para la publicación HTTP y la comprobación del certificado/CRL desde el cliente mostrado. |
| Documentación técnica | Memoria | Índice, secciones y evidencias | PARCIALMENTE VERIFICADO: estructura y referencias internas auditadas; la valoración académica externa no forma parte de estas evidencias. |

## 16. Conclusiones

Se ha desplegado una infraestructura de cuatro nodos con funciones separadas: NGINX como entrada y balanceador, Apache/PHP e IIS/PHP como backends, y MariaDB como persistencia central. Las capturas evidencian operaciones web, acceso compartido a datos, HTTPS con CA interna, redirección HTTP→HTTPS, trazabilidad por cabecera y continuidad durante la indisponibilidad individual de NODO2 y NODO3.

La separación entre aplicación y base de datos permite que ambos backends trabajen con un estado común y limita el puerto 3306 a las IP de aplicación en la configuración observada. El peso 3:1 favorece al backend Linux según la configuración; E98 registra una muestra de 12 peticiones con reparto 9:3, coincidente con el 75 %/25 % configurado. La CA interna permite establecer confianza en clientes configurados para ella; no tiene confianza pública automática. La tolerancia probada cubre la pérdida individual de un backend, no la pérdida de NGINX o MariaDB.

Las evidencias E80–E98 documentan las comprobaciones de ocultación de versión, recursos, edición de Windows, CRUD en NODO3, privilegios CRUD, revocación/CRL, seguridad de acceso directo, continuidad durante la caída de NODO2 y distribución observada tras su recuperación. Siguen fuera del alcance probado la resolución del dominio en todos los nodos, el bloqueo desde todos los posibles clientes, la caída simultánea de nodos, la tolerancia a fallos de NODO1/NODO4, la compatibilidad completa entre versiones PHP y la auditoría del código (consultas preparadas, validación, escape y CSRF). Son límites de la evidencia disponible, no afirmaciones de fallos funcionales.

## 17. Anexos e inventario íntegro de capturas

### 17.1. Notas de reproducción de comandos

Los comandos que se distinguen en las capturas incluyen `Get-VMSwitch`, `Get-VMHost`, `Get-VM`, `ip addr`, `ping`, `curl`, `nginx -t`, `nginx -T`, `nc -zv`, `Test-NetConnection`, `Resolve-DnsName` y consultas SQL de MariaDB. Se citan aquí solo como familias visibles; no se reconstruyen líneas parcialmente ilegibles ni se incluyen secretos. `curl.exe --ssl-no-revoke` omite la comprobación de revocación del certificado en esa prueba concreta.

### 17.2. Inventario de evidencias

Se encontraron **98 imágenes PNG**, E01–E98, sin huecos ni nombres de evidencia duplicados. E80–E98 se integran en los apartados pertinentes, excepto E88, que se conserva sin incrustar porque muestra un hash de autenticación; E91 es la evidencia saneada de sustitución. E01–E92 permanecen sin modificar. Las seis capturas nuevas tienen extensión `.png`, incluidas E93 y E96. Todas las rutas de imágenes enlazadas desde esta memoria se comprobaron contra los archivos presentes en `capturas/`.

| Archivo | Nodo | Contenido / requisito | Capítulo | ¿Incluida? / clasificación |
|---|---|---|---:|---|
| `E01_HyperV_Configuracion_Inicial.png` | Host | Inspección inicial de Hyper-V y VMs | 3 | Sí |
| `E02_NODO3_Creacion_Maquina_Virtual.png` | NODO3 | Creación VM, CPU/RAM/disco visibles parcialmente | 4.3 | Sí |
| `E03_NODO3_Instalacion_Windows_Server.png` | NODO3 | Instalador Windows Server | 4.3 | Sí |
| `E04_NODO3_Identidad_Sistema.png` | NODO3 | Hostname y usuario/grupo administradores | 4.3, 15 | Sí |
| `E05_NODO3_Red_IP_Fija.png` | NODO3 | Interfaz y direccionamiento | 4.3, 5 | Sí |
| `E06_Red_Privada_HyperV.png` | Host | Conmutador interno, host/gateway, NAT | 3 | Sí |
| `E07_NODO3_Conectividad_Internet.png` | NODO3 | Salida a Internet, DNS externo y TCP 443 | 4.3 | No; complementaria (conectividad externa) |
| `E08_NODO2_Creacion_Maquina_Virtual.png` | NODO2 | Creación VM, recursos visibles parcialmente | 4.2 | Sí |
| `E09_NODO2_Instalacion.png` | NODO2 | Pantalla de login/arranque Ubuntu | 4.2 | Sí |
| `E10_NODO2_Red_IP_Fija.png` | NODO2 | IP estática y ruta | 4.2, 5 | Sí |
| `E11_NODO2_Conectividad.png` | NODO2 | Ping a gateway/Internet y DNS | 4.2 | No; complementaria a E10 |
| `E12_NODO2_Apache_Windows.png` | NODO2 | Página por defecto Apache desde Windows | 7 | Sí |
| `E13_NODO2_PHP_Funcionando.png` | NODO2 | `phpinfo()` PHP 8.1.2 | 7 | Sí |
| `E14_NODO4_Creacion.png` | NODO4 | Creación VM y adaptador | 4.4 | Sí |
| `E15_NODO4_Instalacion.png` | NODO4 | Login/arranque Ubuntu | 4.4 | Sí |
| `E16_NODO4_Red_IP_Fija.png` | NODO4 | IP de NODO4 | 4.4, 5 | Sí |
| `E17_NODO4_MariaDB_Instalacion.png` | NODO4 | Instalación MariaDB | 6 | Sí |
| `E18_NODO4_MariaDB_Seguridad.png` | NODO4 | Endurecimiento/configuración local | 6 | Sí |
| `E19_NODO4_MariaDB_Red.png` | NODO4 | Estado y escucha del servicio en red | 6 | Sí |
| `E20_NODO4_Firewall.png` | NODO4 | UFW permite 3306 desde `.20` y `.30` | 6, 10 | Sí |
| `E21_NODO4_DB_Usuarios_Permisos.png` | NODO4 | Grants históricos; permisos amplios y hash visible | 6 | No; conservar original, no incrustar ni incluir en entrega |
| `E22_NODO4_DB_Tabla_Alumnos.png` | NODO4 | Esquema de tabla `alumnos` | 6 | Sí |
| `E23_NODO4_DB_Datos_Prueba.png` | NODO4 | Filas de prueba y consulta | 6, 11 | Sí |
| `E24_NODO2_Conexion_NODO4.png` | NODO2→NODO4 | Prueba TCP 3306 exitosa | 6, 14 | No; complementaria a E25/E58 |
| `E25_NODO2_Consulta_MariaDB.png` | NODO2→NODO4 | Cliente MariaDB consulta filas | 6 | No; complementaria a E23/E26 |
| `E26_NODO2_PHP_MariaDB.png` | NODO2 | PHP confirma conexión con MariaDB | 7 | Sí |
| `E27_NODO2_CRUD_Listado.png` | NODO2 | CRUD: listado, servidor indicado | 7, 11 | Sí |
| `E28_NODO2_CRUD_Eliminar.png` | NODO2 | Diálogo de confirmación de borrado | 11 | Sí; confirmación, no prueba autónoma de borrado |
| `E29_NODO3_Red_Conectividad.png` | NODO3 | Configuración IP y conectividad | 5, 8 | Sí |
| `E30_NODO3_IIS_Funcionando.png` | NODO3 | Página de bienvenida IIS | 8 | Sí |
| `E31_NODO3_PHP_FastCGI.png` | NODO3 | PHP 8.2.12 servido con IIS | 8 | Sí |
| `E32_NODO3_CRUD_Listado.png` | NODO3 | Listado CRUD servido por NODO3 | 8, 11 | Sí |
| `E33_NODO1_Creacion.png` | NODO1 | Creación VM, 2 vCPU/adaptador visibles | 4.1 | Sí |
| `E34_NODO1_Instalacion.png` | NODO1 | Login/arranque de Ubuntu | 4.1 | Sí |
| `E35_NODO1_Red_IP_Fija.png` | NODO1 | IP fija `.10` | 4.1, 5 | Sí |
| `E36_NODO1_NGINX_Funcionando.png` | NODO1 | Página de bienvenida NGINX | 9 | Sí |
| `E37_NODO1_NGINX_Proxy_Balanceador.png` | NODO1 | Configuración proxy y prueba de sintaxis | 9 | Sí |
| `E38_NODO1_Balanceo_Ponderado.png` | NODO1 | Upstream con peso 3:1 y cabecera | 9, 12 | Sí |
| `E39_NODO1_CA_Certificado_Raiz.png` | NODO1 | Creación de CA/certificados | 9 | Sí |
| `E40_NODO1_Certificado_HTTPS.png` | NODO1 | Emisión/identidad del certificado servidor | 9 | Sí |
| `E41_NODO1_HTTPS_Balanceo.png` | NODO1 | Respuestas HTTPS y backend | 9 | Sí |
| `E42_NODO1_HTTPS_Confianza_CA.png` | Cliente/NODO1 | Navegador confía en CA y abre dominio | 5, 9 | Sí |
| `E43_NODO1_Redireccion_HTTP_HTTPS.png` | NODO1 | HTTP 301 a HTTPS | 9 | Sí |
| `E44_NODO1_Bloqueo_Acceso_BBDD.png` | NODO1→NODO4 | Conexión TCP 3306 fallida | 10, 14 | No; repetida con E57 |
| `E45_NODO1_Acceso_Backends.png` | NODO1 | Conexiones HTTP permitidas a ambos upstreams | 10 | Sí |
| `E46_NODO2_Bloqueo_Acceso_Directo.png` | Host→NODO2 | TCP 80 directo falla | 10, 14 | Sí |
| `E47_NODO1_Acceso_Autorizado_NODO2.png` | NODO1→NODO2 | TCP 80 permitido | 10 | Sí |
| `E48_NODO3_Firewall_HTTP_Solo_NODO1.png` | NODO3 | Regla de firewall HTTP desde NODO1 | 8, 10 | Sí |
| `E49_NODO3_Bloqueo_Acceso_Directo.png` | Host→NODO3 | Test TCP 80 falla; ping responde | 10, 14 | Sí |
| `E50_NODO1_Acceso_Autorizado_NODO3.png` | NODO1→NODO3 | TCP 80 permitido | 10 | Sí |
| `E51_NODO1_Balanceo_Ponderado_Trazabilidad.png` | NODO1 | Peticiones repetidas, cabecera identifica `.20`/`.30` | 12 | Sí |
| `E52_NODO1_Tolerancia_Fallos_NODO3.png` | NODO1/NODO3 | UI continúa con backend Windows fuera de servicio | 13 | Sí |
| `E53_CRUD_Operacion_Con_NODO3_Apagado.png` | NODO2/NODO3 | Aplicación y operación con NODO3 apagado | 11, 13 | Sí |
| `E54_NODO4_Persistencia_Datos_Alta_Disponibilidad.png` | NODO4 | Consulta de datos tras operación | 13 | Sí |
| `E55_NODO1_Recuperacion_NODO3.png` | NODO1/NODO3 | Prueba HTTP/conectividad tras recuperación | 13 | Sí |
| `E56_NODO1_Balanceo_Restaurado.png` | NODO1 | Peticiones tras volver NODO3 | 13 | Sí |
| `E57_NODO1_Bloqueo_Acceso_MariaDB.png` | NODO1→NODO4 | `nc` a 3306 falla | 10, 14 | Sí |
| `E58_NODO2_Acceso_Autorizado_MariaDB.png` | NODO2→NODO4 | Conexión MariaDB exitosa | 6, 14 | Sí |
| `E59_NODO3_Acceso_Autorizado_MariaDB.png` | NODO3→NODO4 | Test TCP 3306 exitoso | 6, 14 | Sí |
| `E60_Aislamiento_Seguridad.png` | NODO1/NODO2 | Pruebas mezcladas de acceso a servicios | 10 | No; complementaria/solapada con E44–E59 |
| `E61_HTTPS_Trazabilidad_Backend.png` | NODO1 | Respuestas HTTPS y cabecera de backend | 9, 12 | Sí |
| `E62_Tolerancia_Fallos_Backend.png` | NODO1/NODO3 | Backend caído, aplicación sigue con backend sano | 13 | No; repetida/complementaria a E52 |
| `E63_CRUD_Alta_Con_NODO3_Apagado.png` | NODO2/NODO3 | Alta y fila nueva durante caída | 11, 13 | Sí |
| `E64_Persistencia_CRUD_NODO4.png` | NODO4 | Consulta; primer intento usa tabla inexistente, luego consulta correcta | 13, 17.1 | Sí; también diagnóstica |
| `E65_Recuperacion_NODO3.png` | NODO1/NODO3 | Conexión permitida tras recuperación | 13 | Sí |
| `E66_Balanceo_Recuperacion_NODO3.png` | NODO1/NODO3 | Cabeceras muestran backend reincorporado | 12, 13 | Sí |
| `E67_CRUD_Edicion_Alumno.png` | CRUD | Formulario/resultado de edición | 11 | Sí |
| `E68_CRUD_Eliminacion_Alumno.png` | CRUD | Resultado de eliminación en página | 11 | Sí |
| `E69_NODO1_Configuracion_Balanceo_Ponderado.png` | NODO1 | Parámetros `weight=3` y `weight=1` | 9, 12 | Sí |
| `E70_NODO1_Configuracion_Completa_NGINX.png` | NODO1 | Configuración consolidada y cabeceras | 9 | Sí |
| `E71_NODO1_NGINX_Validacion_y_Puertos.png` | NODO1 | Validación/escucha de servicio | 9 | Sí |
| `E72_NODO1_NGINX_Arranque_Automatico.png` | NODO1 | Servicio habilitado al arranque | 9 | Sí |
| `E73_NODO1_Certificado_HTTPS.png` | NODO1 | Certificado emitido para el dominio | 9 | Sí |
| `E74_Prueba1_Usuarios_Admin_4Nodos.png` | Cuatro nodos | Usuarios/admin en varias consolas | 15 | No; complementaria a E04 y capturas de identidad |
| `E75_PRUEBA_Resolucion_Nombres_Balanceador.png` | Cliente Windows | Nombre resuelve a `.10` | 5 | Sí |
| `E76_Prueba_HTTPS_Windows_Backend.png` | Cliente/NODO1 | curl HTTPS 200 y cabecera backend; `--ssl-no-revoke` | 9, 12 | Sí |
| `E77_Prueba_Aislamiento_Backends.png` | Host→NODO2/NODO3 | TCP 80 falla en ambos; ICMP responde | 10, 14 | Sí |
| `E78_Prueba_Aislamiento_Base_Datos.png` | Host→NODO4 | TCP 3306 falla; ping responde | 10, 14 | Sí |
| `E79_NODO2_NODO3_Acceso_Autorizado_MariaDB.png` | NODO2/NODO3→NODO4 | Dos pruebas de acceso permitido | 6, 14 | No; repetida/complementaria a E58–E59 |
| `E80_NODO1_Ocultacion_Version_NGINX.png` | Cliente/NODO1 | Respuestas HTTP/HTTPS: versión oculta, `X-Backend-Server` conservada | 9, 15 | Sí |
| `E81_Nombres_Dominio_Metodo_Resolucion.png` | Cliente Windows | Entrada `hosts` y resolución de `daw26ikf.test` a `.10` | 5 | Sí; no acredita distribución a otros equipos |
| `E82_Recursos_Reales_Cuatro_VMs.png` | Hyper-V | CPU, memoria dinámica, máximos y discos de las cuatro VMs | 2, 4, 15 | Sí |
| `E83_NODO3_Edicion_Windows_Server_Core.png` | NODO3 | Windows Server 2022 Standard Server Core y versión/build | 4.3, 15 | Sí |
| `E84_NODO3_CRUD_Alta.png` | NODO3/NODO4 | Alta atendida por NODO3 y registro consultado en NODO4 | 8, 11 | Sí |
| `E85_NODO3_CRUD_Edicion.png` | NODO3/NODO4 | Edición atendida por NODO3 y valor actualizado en NODO4 | 8, 11 | Sí |
| `E86_NODO3_CRUD_Eliminacion.png` | NODO3/NODO4 | Eliminación atendida por NODO3 y ausencia consultada en NODO4 | 8, 11 | Sí |
| `E87_NODO2_Netplan_DNS.png` | NODO2 | Netplan activo, dirección, ruta y resolutores configurados | 5 | Sí |
| `E88_NODO4_Minimos_Privilegios_Sin_Hash.png` | NODO4 | Permisos CRUD para `.20`/`.30`; también deja visible un hash | 6, 15 | No; conservar original, no incluir en entrega; sustituida por E91 |
| `E89_HTTPS_Revocacion_CRL.png` | Cliente/NODO1 | CDP del certificado y respuesta HTTPS 200 | 9, 14 | Sí; por sí sola no acredita validación de revocación |
| `E90_NODO1_CRL_Publicacion_HTTP.png` | NODO1/cliente | CRL con fechas de validez y respuesta HTTP 200 | 9, 14 | Sí; demuestra publicación y descarga HTTP |
| `E91_NODO4_Minimos_Privilegios_Sin_Hash.png` | NODO4 | Ocho grants: CRUD solo para cuentas de `.20` y `.30`, sin hashes | 6, 15 | Sí; evidencia saneada |
| `E92_NODO1_Verificacion_Revocacion_CRL.png` | Cliente/NODO1 | `certutil -urlfetch -verify` descarga CRL y termina correctamente | 9, 14, 15 | Sí; valida certificado/CRL desde el cliente capturado |
| `E93_Prueba_Seguridad_Acceso_Directo.png` | Cliente/NODO1–NODO4 | Fallos TCP directos a puerto 80 de NODO2, NODO3 y NODO4; HTTPS 200 por NODO1 con cabecera de ambos backends | 10, 14 | Sí; no prueba TCP 3306 |
| `E94_Alta_Disponibilidad_Caida_NODO2.png` | NODO1/NODO2/NODO3 | NODO2 desconectado; HTTPS 200 atendido por NODO3 | 13 | Sí |
| `E95_Alta_Disponibilidad_CRUD_NODO3.png` | NODO3/NODO4 | Edición CRUD del ID 24 mientras NODO2 está apagado; valor y email visibles | 11, 13 | Sí |
| `E96_Alta_Disponibilidad_Persistencia_MariaDB.png` | NODO4 | Consulta SQL confirma los valores del ID 24 durante la caída de NODO2 | 6, 13 | Sí |
| `E97_Alta_Disponibilidad_Recuperacion_NODO2.png` | NODO1/NODO2 | HTTPS 200 y cabecera identifica NODO2 tras su recuperación | 13 | Sí |
| `E98_Balanceo_Recuperacion_Distribucion_3a1.png` | NODO1 | Muestra de 12 peticiones: nueve respuestas de NODO2 y tres de NODO3 (75 %/25 %) | 12, 13 | Sí; resultado limitado a la muestra |

### 17.3. Revisión final de evidencias E80–E98

| Evidencia | Estado | Resultado comprobado |
|---|---|---|
| E80 | Correcta | NGINX no revela su versión en las respuestas capturadas; conserva `X-Backend-Server`. |
| E81 | Correcta | Resolución mediante `hosts` a `.10` en el cliente Windows. |
| E82 | Correcta | Recursos configurados de las cuatro VMs visibles. |
| E83 | Correcta | Windows Server 2022 Standard Server Core confirmado. |
| E84 | Correcta | Alta en NODO3 y registro confirmado en NODO4. |
| E85 | Correcta | Edición en NODO3 y actualización confirmada en NODO4. |
| E86 | Correcta | Eliminación en NODO3 y ausencia confirmada en NODO4. |
| E87 | Correcta | Netplan, ruta y DNS de NODO2 visibles. |
| E88 | Necesita cambios | Permisos CRUD correctos, pero expone un hash; no incrustar ni entregar esta versión. |
| E89 | Correcta, con alcance limitado | Muestra CDP y HTTPS; la comprobación efectiva se completa con E92. |
| E90 | Correcta | CRL publicada y accesible por HTTP con fechas de validez. |
| E91 | Correcta | Ocho grants limitados a `DELETE`, `INSERT`, `SELECT`, `UPDATE` para `.20` y `.30`; no se muestran hashes. |
| E92 | Correcta | `certutil -urlfetch -verify` descarga la CRL base y declara correcta la comprobación de revocación del certificado final. |
| E93 | Correcta, con alcance limitado | Fallan las conexiones TCP directas a HTTP en NODO2, NODO3 y NODO4 desde las fuentes que aparecen en la captura; HTTPS por NODO1 responde 200 y presenta ambos backends. No prueba 3306. |
| E94 | Correcta | NODO2 aparece desconectado y NODO3 responde HTTP 200 mediante NODO1. |
| E95 | Correcta | La edición del alumno ID 24 se completa en NODO3 con los valores mostrados mientras NODO2 está apagado. |
| E96 | Correcta | Consulta SQL en NODO4 confirma el nombre y email del ID 24 durante la caída. |
| E97 | Correcta | Tras iniciar NODO2, HTTPS responde 200 y la cabecera identifica `10.28.3.20:80`. |
| E98 | Correcta, con alcance limitado | En 12 peticiones se observan 9 respuestas de NODO2 y 3 de NODO3; el reparto de la muestra es 75 %/25 %. |

### 17.4. Contradicciones y limitaciones detectadas

1. E64 contiene un error al consultar `daw26ikf.alumno` (singular); la consulta posterior usa `alumnos` y muestra resultados. No es evidencia de pérdida de datos.
2. Las versiones de PHP son distintas: 8.1.2 en NODO2 y 8.2.12 en NODO3. No se muestra una prueba de compatibilidad completa.
3. E81 confirma resolución mediante `hosts` en el cliente Windows capturado; no demuestra que todos los nodos/clientes tengan la misma resolución.
4. Se usan pruebas negativas desde el host Windows, NODO1 y los orígenes de cliente visibles en E93; no debe afirmarse un bloqueo universal desde cualquier origen sin ampliar las pruebas.
5. E76 omite revocación mediante `--ssl-no-revoke`; E92 aporta una comprobación posterior correcta desde el cliente capturado.
6. Las pruebas de alta disponibilidad cubren la caída individual de NODO2 (E94–E97) y NODO3 (E52–E66), con NODO1 y NODO4 operativos. No se ha probado la caída simultánea de varios nodos ni la tolerancia a fallos de NODO1 o NODO4; ambos siguen siendo puntos únicos de fallo.

