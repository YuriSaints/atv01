// Elementos do DOM
const caixaDeBusca = document.getElementById('caixaDeBusca');
const botaoDeBusca = document.getElementById('botaoDeBusca');
const resultadosDiv = document.getElementById('resultados');
const formCadastro = document.getElementById('formCadastro');
const msgCadastro = document.getElementById('msgCadastro');
const btnAutores = document.getElementById('btnAutores');
const listaAutores = document.getElementById('listaAutores');

// =================== FUNÇÃO: BUSCAR LIVROS ===================
const realizarBusca = () => {
    const termo = caixaDeBusca.value.trim();

    if (termo.length < 2) {
        resultadosDiv.innerHTML = '<p>Digite pelo menos 2 caracteres para buscar.</p>';
        return;
    }

    fetch(`/api/livros/pesquisar?termo=${encodeURIComponent(termo)}`)
        .then(res => res.json())
        .then(livros => exibirResultados(livros))
        .catch(err => {
            console.error('Erro ao buscar livros:', err);
            resultadosDiv.innerHTML = '<p>Erro ao buscar livros. Tente novamente.</p>';
        });
};

// =================== FUNÇÃO: EXIBIR RESULTADOS ===================
const exibirResultados = (livros) => {
    resultadosDiv.innerHTML = '';

    if (livros.length === 0) {
        resultadosDiv.innerHTML = '<p>Nenhum livro encontrado.</p>';
        return;
    }

    livros.forEach(livro => {
        const card = document.createElement('div');
        card.className = 'livro-card';
        card.innerHTML = `
            <h3>${livro.titulo}</h3>
            <p><strong>Autor(es):</strong> ${livro.autores || 'Sem autores cadastrados'}</p>
            <p><strong>Gênero:</strong> ${livro.genero}</p>
            <p><strong>Ano:</strong> ${livro.ano_publicacao}</p>
        `;

        // Botão de excluir
        const btnExcluir = document.createElement('button');
        btnExcluir.textContent = 'Excluir';
        btnExcluir.dataset.id = livro.livro_id;

        btnExcluir.addEventListener('click', async () => {
            if (!confirm(`Deseja realmente excluir o livro "${livro.titulo}"?`)) return;

            try {
                const res = await fetch(`/api/livros/${livro.livro_id}`, { method: 'DELETE' });
                const data = await res.json();

                if (res.ok) {
                    alert(data.message);
                    card.remove();
                } else {
                    alert(data.error || 'Erro ao excluir livro.');
                }
            } catch (err) {
                console.error('Erro ao excluir livro:', err);
            }
        });

        card.appendChild(btnExcluir);
        resultadosDiv.appendChild(card);
    });
};

// =================== EVENTOS ===================
botaoDeBusca.addEventListener('click', realizarBusca);
caixaDeBusca.addEventListener('keyup', e => { if (e.key === 'Enter') realizarBusca(); });

// =================== CADASTRAR LIVRO ===================
formCadastro.addEventListener('submit', async e => {
    e.preventDefault();

    const titulo = document.getElementById('titulo').value.trim();
    const ano = document.getElementById('ano').value.trim();
    const genero = document.getElementById('genero').value.trim();

    if (!titulo || !ano || !genero) return alert('Preencha todos os campos.');

    try {
        const res = await fetch('/api/livros/novo', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ titulo, ano_publicacao: ano, genero })
        });

        const data = await res.json();

        // Mostra mensagem e limpa formulário
        msgCadastro.innerText = res.ok ? data.message : data.error;
        if (res.ok) {
            formCadastro.reset();
            // Atualiza automaticamente a lista de livros pesquisando o termo recém-cadastrado
            caixaDeBusca.value = titulo;
            realizarBusca();
        }
    } catch (err) {
        console.error('Erro ao cadastrar livro:', err);
        msgCadastro.innerText = 'Erro na comunicação com o servidor.';
    }
});

// =================== LISTAR AUTORES ===================
btnAutores.addEventListener('click', async () => {
    try {
        const res = await fetch('/api/autores');
        const autores = await res.json();

        listaAutores.innerHTML = '';
        autores.forEach(a => {
            const li = document.createElement('li');
            li.textContent = `${a.nome} (${a.nacionalidade || 'N/A'})`;
            listaAutores.appendChild(li);
        });
    } catch (err) {
        console.error('Erro ao listar autores:', err);
        alert('Erro ao listar autores. Tente novamente.');
    }
});
