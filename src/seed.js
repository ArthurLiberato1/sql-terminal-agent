//gerar arquivo acess.log fake (simualçao de acesso de sistema)
import {createWriteStream, statSync} from 'fs';
import {faker} from '@faker-js/faker';
import {LOG_FILE, LOG_INTERVAL} from './constants.js';

const maxRecords=Number(process.argv[2] || Infinity) ; // Número máximo de registros a serem gerados (padrão: 1000) esse array é a posição da palavra no comando, ex: node src/seed.js 1000, o 1000 é a posição 2 do array process.argv e node a posição 0, src/seed.js a posição 1, e o 1000 a posição 0.
//npm run seed -- abc -> o abc é usado pelo npm para injetar e passar como parâmetro para o script, definido no package.json.
if ((!Number.isInteger(maxRecords) && Number.isFinite(maxRecords)) || Number.isNaN(maxRecords) || maxRecords < 0) {
    console.error('uso: npm run seed -- <quantidade>');
    console. error('quantidade deve ser um número inteiro maior que zero.');
    process.exit(1);
}

const stream = createWriteStream(LOG_FILE);

function generateUser(){
    return{
        ip: faker.internet.ip(),
        username: faker.internet.userName(),
        first_name: faker.person.firstName(),
        last_name: faker.person.lastName(),
        email: faker.internet.email(),
        location: faker.location.city(),
        job_area: faker.person.jobArea(),
        company: faker.company.name(),
        job_title: faker.person.jobTitle()
    }
}

function generateLogEntry(user){
    return{
        ...user,
        id: faker.string.uuid(),
        timestamp: faker.date.recent().toISOString()
    }
}
//backpressure implementation (quero que o node escreva uma nova linha no arquivo, mas se não conseguir, quando tiver mais tranquilo avisa (drain -> chamado quando dá uma aliviada))
function writeRecord(line){
    return new Promise((resolve) => {
        if(!stream.write(line)){
            stream.once('drain', resolve);
        } else {
            resolve();
        }
    })
}

console.log(`Gerando registros de log no arquivo ${LOG_FILE}... (Ctrl+C para interromper)`);
console.log(`Limite de registros: ${maxRecords.toLocaleString()}`);

const users=Array.from({length: 5}, generateUser);

function convertFromBytesToGB(bytes){
    return (bytes / 1024 / 1024 / 1024).toFixed(4);
}

process.on('SIGINT', () => {
    stream.end(() => {
        const {size} = statSync(LOG_FILE);
        console.log(`Geração interrompida: ${count.toLocaleString()} registros | Tamanho do arquivo: ${convertFromBytesToGB(size)} GB`);
    });
})


let count=0;
while(count < maxRecords){
    const user=faker.helpers.arrayElement(users);
    const record=generateLogEntry(user);

    await writeRecord(JSON.stringify(record) + '\n');
    count++;

    if(count % LOG_INTERVAL === 0){
        const {size} = statSync(LOG_FILE);
        console.log(`Registros: ${count.toLocaleString()} | Tamanho do arquivo: ${convertFromBytesToGB(size)} GB`);//transforma de byte->kb->mb->gb
    }
}

stream.end(() => {
    const {size} = statSync(LOG_FILE);
    console.log(`Geração concluída: ${count.toLocaleString()} registros | Tamanho do arquivo: ${convertFromBytesToGB(size)} GB`);
})

