import {createInterface} from 'readline';
import {styleText} from 'node:util';
import {generateSqlObject} from './ai.js';
import {createDb} from './db.js';
import {DB_NAME} from './constants.js';

const db = createDb(DB_NAME);
const rl = createInterface({
    input: process.stdin,
    output: process.stdout,
    terminal: true
});

function prompt(text){
    return new Promise(resolve => {rl.question(text,resolve)});
}

rl.on("close", () => {
    db.close();
    console.log(styleText("gray", "\nSessão encerrada. Até logo!"));
    process.exit(0);    
})
console.log(styleText(["bold","cyan"],"\nBem-vindo ao Terminal SQL com Assistente de IA! Pressione Ctrl+C para sair.\n"));
while(true){
    const question = await prompt(styleText(["bold","magenta"],"Digite sua pergunta: "));
    if(question.trim()){
        continue;
    }

    try{
        const sqlObject = await generateSqlObject(question);
        const {sql, explanation} = sqlObject;
        console.log(styleText("cyan","\nQuery SQL sugerida:\n"));
        console.log(styleText("red",sql));
        console.log(styleText("cyan","\nExplicação:\n"));
        console.log(styleText("yellow",explanation));

        const confirm = await prompt(styleText(["bold","green"],"\nDeseja executar esta query? (s/n): "));
        if(confirm.toLowerCase() === 's'){
            const result = await db.query(sql);
            const answer = await generateAnswer(result);
            console.log(styleText("green","\nResultado da execução:\n"));
            console.table(answer);
        }
        else{
            console.log(styleText("yellow","\nQuery não executada.\n"));
        }
    }
    catch(error){
        console.log(styleText("red",`\nErro ao processar a solicitação: ${error.message}\n`));
    }
}
