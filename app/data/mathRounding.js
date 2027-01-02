// As perguntas de Matemática A que pedem um arredondamento. `final`: as etapas do resultado final; `between`: as
// contas intermédias com um número de casas decimais pedido; `before`: a etapa do valor por arredondar. `values`: o
// valor com mais casas do que alguém escreve (nas intermédias, também o que dá a partir da anterior já arredondada).
// `from`: como o resultado final sai do valor de outra etapa, para quem arredondou pelo caminho.
// `early`: a que resultado se chega por arredondar cedo de mais («1,07⁵=1,4», «cosθ=0,44»). `otherUnit`: o resultado
// noutra unidade. `joined`: o resultado escrito com o nome de outra etapa («cosθ=4/9=63,6°»). Uma pergunta nova com
// «arredonda» ou «casas decimais» no enunciado tem de entrar aqui (há um teste para isso). Regras em app/lib/rounding.js.
export const MATH_ROUNDING={
  "CRV2-12EXPL-MOD-STEPS-1":{final:{decimals:0,values:{rounded:1402.5517307}},before:{raw:1402.5517307},early:{raw:[1400],rounded:[1400]}},
  "MFE1-11PE-ANGULO":{final:{decimals:1,values:{angle:63.6122000}},early:{angle:[63.9,66.4]},otherUnit:{angle:{value:1.1102423,says:/rad|cos|arc/iu,not:/°|º|grau/iu,asks:"em graus"}},joined:{angle:{step:"cosine",typed:"cosθ",meant:"θ"}}},
  "MFE1-12IE-PROPORCAO":{final:{decimals:3,values:{lower:0.2153517677,upper:0.2846482323},from:{step:"margin",lower:margin=>0.25-margin,upper:margin=>0.25+margin}},between:{decimals:4,values:{standardError:[0.0176776695],margin:[0.0346482323,0.034692]}}}
};
