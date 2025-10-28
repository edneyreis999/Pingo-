# Decisões de arquitetura do Projeto

## Domain

### Entidades

- Entidades Puristas com nenhuma ou o minimo de interferencia possível de depedencia de outras libs ou framework.
- Nome de variaveis em CamelCase.
- Todos os motivos para mudanças de uma entidade devem ser representados por um metodo statico/Comando dentro da classe da Entidade.
- Usar Factory Method.
- A modelagem da entidade deve ser expressivas com intenções claras
- Sempre que possível fazer o uso de Objetos de Valores livres de efeitos colaterais e imutavel.
