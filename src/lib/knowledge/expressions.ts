export const EXPRESSION_SYNTAX = `
## Expression Syntax Reference

All expressions use double curly braces: {{$context...}}

### User Input
{{$context.$system.$inputMessage}}

### Node Output (direct)
{{$context.$nodes.[NODE_CODE].$output}}
{{$context.$nodes.[NODE_CODE].$output.fieldName}}
{{$context.$nodes.[NODE_CODE].$output.items}}
{{$context.$nodes.[NODE_CODE].$output.items[0].FieldName}}

### Code Node Output
Code nodes wrap return value in .result:
{{$context.$nodes.[CODE_NODE].$output.result}}
{{$context.$nodes.[CODE_NODE].$output.result.fieldName}}

### Loop Current Item
{{$context.$nodes.[LOOP_CODE].$currentItem}}
{{$context.$nodes.[LOOP_CODE].$currentItem.FieldName}}

### Nested Node Output (node inside a loop)
{{$context.$nodes.[LOOP_CODE].[INNER_NODE_CODE].$output}}

### Workflow Variables
{{$context.$variables.[VARIABLE_NAME]}}

### Workflow Metadata
{{$context.$workflow.$name}}

### Human Approval Output
{{$context.$nodes.[HUMAN_CODE].$actionPerformed}}
{{$context.$nodes.[HUMAN_CODE].$feedbackReceived}}

### RAG Output
{{$context.$nodes.[RAG_NODE].$output.value}}
{{$context.$nodes.[RAG_NODE].$output.citations[0].citedText}}

### Important Notes
- CODE nodes: In sourceCode, do NOT use {{}} expressions. Access context directly: $context.$nodes.NODE.$output
- LLM/BO/Switch/Condition nodes: USE {{}} expressions in input values
- Node codes in expressions must match the "code" field exactly (UPPER_SNAKE_CASE)
`;
