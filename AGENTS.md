# AGENTS.md

## Estado del repositorio
- Proyecto nuevo (greenfield): sin manifiestos, código, configuración ni tests. No asumir estructura, dependencias ni comandos; verificar siempre el manifiesto antes de ejecutarlos.
- Remoto: `diegocambiaso/agencia-noticias` (privado). La carpeta local `news` y el repo no comparten nombre; rama principal `main`.

## Producto y flujo editorial
- Portal para **buscar, proponer, seleccionar, curar y publicar** noticias.
- Ciclo de vida acordado de cada noticia: `propuesta` → `selección` → `curaduría` → `publicada` (la búsqueda alimenta las propuestas). Nada se publica sin pasar por esos estados.
- Idioma del portal y de la comunicación del proyecto: español.

## Restricciones técnicas
- Tecnologías simples: la prioridad inicial es probar el flujo editorial completo de extremo a extremo, no montar una plataforma compleja.
- Debe poder correrse en un **servidor gratuito** durante la prueba: evitar infraestructura de pago y servicios que exijan plan superior o proceso siempre encendido.

## Comandos y verificación
- Aún no hay comandos definidos. Al crear el primer scaffold, documentar aquí los comandos exactos de arranque, verificación y build (y su orden si importa), además de cómo ejecutar una sola prueba o un solo módulo.
- Tras cualquier cambio, verificar con los comandos del manifiesto y comprobar el recorrido `propuesta` → `publicada`.
