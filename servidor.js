const express = require('express');
const mysql = require('mysql2');

const app = express();
const port = 3000;

// Middleware para ler JSON enviado no corpo das requisições (POST/PUT)
app.use(express.json());
// Serve arquivos estáticos (HTML, CSS, JS) da pasta 'public'
app.use(express.static('public'));

// Configuração da conexão com o banco de dados usando pool
// Usamos createPool para melhorar performance e escalabilidade, pois mantém múltiplas conexões abertas
// em vez de criar e destruir a cada requisição (como createConnection faria).
const pool = mysql.createPool({
    host: 'localhost',          // Endereço do servidor MySQL
    user: 'root',               // Usuário do banco
    password: 'n tem senha aqui',        // Senha do usuário
    database: 'biblioteca',     // Nome do banco de dados
    waitForConnections: true,   // Aguarda conexões disponíveis se o limite for atingido
    connectionLimit: 10,        // Número máximo de conexões simultâneas no pool
    queueLimit: 0               // Sem limite de requisições enfileiradas
}).promise();

// =================== ROTA: BUSCAR LIVROS (READ) ===================
app.get('/api/livros/pesquisar', async (req, res) => { 
    try {
        const termo = req.query.termo;

        if (!termo) return res.json([]);

        const termoDeBusca = `%${termo}%`;
        const sql = `
        SELECT 
            L.livro_id,
            L.titulo, 
            L.ano_publicacao, 
            L.genero,
            GROUP_CONCAT(A.nome SEPARATOR ', ') AS autores
        FROM LIVRO AS L
        LEFT JOIN LIVRO_AUTOR AS LA ON L.livro_id = LA.livro_id
        LEFT JOIN AUTOR AS A ON LA.autor_id = A.autor_id
        WHERE L.titulo LIKE ? OR A.nome LIKE ?
        GROUP BY L.livro_id
        ORDER BY L.titulo;
    `;
    
        const [results] = await pool.query(sql, [termoDeBusca, termoDeBusca]);
        res.json(results);
    } catch (err) {
        console.error("ERRO NO BACKEND:", err);
        res.status(500).json({ error: 'Ocorreu um erro no servidor ao processar sua busca.' });
    }
});

// =================== ROTA: CADASTRAR LIVRO (CREATE) ===================
app.post('/api/livros/novo', async (req, res) => {
    try {
        const { titulo, ano_publicacao, genero } = req.body;

        if (!titulo || !ano_publicacao || !genero) {
            return res.status(400).json({ error: 'Todos os campos são obrigatórios.' });
        }

        const sql = `INSERT INTO LIVRO (titulo, ano_publicacao, genero) VALUES (?, ?, ?)`;
        const [result] = await pool.query(sql, [titulo, ano_publicacao, genero]);

        res.json({ message: 'Livro cadastrado com sucesso!', id: result.insertId });
    } catch (err) {
        console.error("Erro ao cadastrar livro:", err);
        res.status(500).json({ error: 'Erro no servidor.' });
    }
});

// =================== ROTA: LISTAR AUTORES (READ) ===================
app.get('/api/autores', async (req, res) => {
    try {
        const [rows] = await pool.query('SELECT * FROM AUTOR');
        res.json(rows);
    } catch (err) {
        console.error("Erro ao buscar autores:", err);
        res.status(500).json({ error: 'Erro no servidor.' });
    }
});

// =================== ROTA: EXCLUIR LIVRO (DELETE) ===================
app.delete('/api/livros/:id', async (req, res) => {
    try {
        const id = Number(req.params.id);

        if (isNaN(id)) return res.status(400).json({ error: 'ID inválido.' });

        // Apaga relacionamentos na tabela LIVRO_AUTOR antes para não violar chave estrangeira
        await pool.query('DELETE FROM LIVRO_AUTOR WHERE livro_id = ?', [id]);

        // Apaga o livro
        const [result] = await pool.query('DELETE FROM LIVRO WHERE livro_id = ?', [id]);

        if (result.affectedRows === 0) {
            return res.status(404).json({ error: 'Livro não encontrado.' });
        }

        res.json({ message: 'Livro excluído com sucesso!' });
    } catch (err) {
        console.error("Erro ao excluir livro:", err);
        res.status(500).json({ error: 'Erro no servidor.' });
    }
});

// =================== INICIA SERVIDOR ===================
app.listen(port, () => {
    console.log(`Servidor da biblioteca rodando em http://localhost:${port}`);
});
