from flask import Flask, render_template, request, jsonify
import sqlite3
from contextlib import contextmanager

app = Flask(__name__)

# Database connection helper
@contextmanager
def get_db():
    conn = sqlite3.connect('financeiro.db')
    conn.row_factory = sqlite3.Row
    try:
        yield conn
    finally:
        conn.close()

def get_semana_from_dia(dia):
    """Retorna a semana baseado no dia do mês"""
    if 1 <= dia <= 6:
        return '1-6'
    elif 7 <= dia <= 13:
        return '7-13'
    elif 14 <= dia <= 20:
        return '14-20'
    elif 21 <= dia <= 27:
        return '21-27'
    else:
        return '28-31'

# Initialize database on first run
def init_db():
    with get_db() as conn:
        cursor = conn.cursor()
        
        # Tabela de Custos Fixos
        cursor.execute('''
            CREATE TABLE IF NOT EXISTS custos_fixos (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                compromisso TEXT NOT NULL,
                vencimento INTEGER NOT NULL,
                valor REAL NOT NULL,
                tipo TEXT NOT NULL CHECK(tipo IN ('casa', 'loja'))
            )
        ''')
        
        # Tabela de Custos Operacionais
        cursor.execute('''
            CREATE TABLE IF NOT EXISTS custos_operacionais (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                data INTEGER NOT NULL,
                semana TEXT NOT NULL,
                origem TEXT NOT NULL,
                valor REAL NOT NULL
            )
        ''')
        
        # Tabela de Vendas Semanais
        cursor.execute('''
            CREATE TABLE IF NOT EXISTS vendas_semanais (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                semana TEXT NOT NULL,
                quantidade INTEGER NOT NULL,
                valor_bruto REAL NOT NULL,
                custo REAL NOT NULL,
                lucro REAL NOT NULL
            )
        ''')
        
        # Tabela de Vendas Diárias
        cursor.execute('''
            CREATE TABLE IF NOT EXISTS vendas_diarias (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                dia INTEGER NOT NULL,
                quantidade INTEGER NOT NULL,
                valor_bruto REAL NOT NULL,
                custo REAL NOT NULL,
                lucro REAL NOT NULL
            )
        ''')
        
        # Tabela de Pró-labore
        cursor.execute('''
            CREATE TABLE IF NOT EXISTS prolabores (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                semana TEXT NOT NULL,
                valor_bruto REAL NOT NULL,
                percentual_10 REAL NOT NULL,
                valor_investimento REAL NOT NULL,
                valor_caixa REAL NOT NULL
            )
        ''')
        
        # Tabela de Fechamentos Semanais
        cursor.execute('''
            CREATE TABLE IF NOT EXISTS fechamentos_semanais (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                semana TEXT NOT NULL UNIQUE,
                total_vendido REAL NOT NULL,
                total_custos_operacionais REAL NOT NULL,
                total_custos_fixos REAL NOT NULL,
                total_custos REAL NOT NULL,
                lucro_liquido REAL NOT NULL,
                prolabore_10 REAL NOT NULL,
                valor_investimento REAL NOT NULL,
                valor_caixa REAL NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        ''')
        
        # Tabela de Fechamentos Diários
        cursor.execute('''
            CREATE TABLE IF NOT EXISTS fechamentos_diarios (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                dia INTEGER NOT NULL UNIQUE,
                total_vendido REAL NOT NULL,
                total_custos REAL NOT NULL,
                lucro_liquido REAL NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        ''')
        
        conn.commit()

# Initialize database when app starts
with app.app_context():
    init_db()

# Rotas
@app.route('/')
def index():
    return render_template('index.html')

# CUSTOS FIXOS
@app.route('/api/custos-fixos', methods=['GET'])
def get_custos_fixos():
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute('SELECT * FROM custos_fixos ORDER BY vencimento')
        rows = cursor.fetchall()
        custos = [dict(row) for row in rows]
    return jsonify(custos)

@app.route('/api/custos-fixos', methods=['POST'])
def add_custo_fixo():
    data = request.json
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute('''
            INSERT INTO custos_fixos (compromisso, vencimento, valor, tipo)
            VALUES (?, ?, ?, ?)
        ''', (data['compromisso'], int(data['vencimento']), float(data['valor']), data['tipo']))
        conn.commit()
        custo_id = cursor.lastrowid
        
        cursor.execute('SELECT * FROM custos_fixos WHERE id = ?', (custo_id,))
        custo = dict(cursor.fetchone())
    return jsonify(custo), 201

@app.route('/api/custos-fixos/<int:custo_id>', methods=['PUT'])
def update_custo_fixo(custo_id):
    data = request.json
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute('''
            UPDATE custos_fixos 
            SET compromisso = ?, vencimento = ?, valor = ?, tipo = ?
            WHERE id = ?
        ''', (data['compromisso'], int(data['vencimento']), float(data['valor']), data['tipo'], custo_id))
        conn.commit()
        
        cursor.execute('SELECT * FROM custos_fixos WHERE id = ?', (custo_id,))
        custo = dict(cursor.fetchone())
    return jsonify(custo)

@app.route('/api/custos-fixos/<int:custo_id>', methods=['DELETE'])
def delete_custo_fixo(custo_id):
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute('DELETE FROM custos_fixos WHERE id = ?', (custo_id,))
        conn.commit()
    return jsonify({'success': True})

@app.route('/api/custos-fixos/total', methods=['GET'])
def get_total_custos_fixos():
    tipo = request.args.get('tipo')
    with get_db() as conn:
        cursor = conn.cursor()
        if tipo:
            cursor.execute('SELECT SUM(valor) as total FROM custos_fixos WHERE tipo = ?', (tipo,))
        else:
            cursor.execute('SELECT SUM(valor) as total FROM custos_fixos')
        result = cursor.fetchone()
        total = result['total'] if result['total'] else 0
    return jsonify({'total': total})

# CUSTOS OPERACIONAIS
@app.route('/api/custos-operacionais', methods=['GET'])
def get_custos_operacionais():
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute('SELECT * FROM custos_operacionais ORDER BY data')
        rows = cursor.fetchall()
        custos = [dict(row) for row in rows]
    return jsonify(custos)

@app.route('/api/custos-operacionais', methods=['POST'])
def add_custo_operacional():
    data = request.json
    dia = int(data['data'])
    semana = get_semana_from_dia(dia)
    
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute('''
            INSERT INTO custos_operacionais (data, semana, origem, valor)
            VALUES (?, ?, ?, ?)
        ''', (dia, semana, data['origem'], float(data['valor'])))
        conn.commit()
        custo_id = cursor.lastrowid
        
        cursor.execute('SELECT * FROM custos_operacionais WHERE id = ?', (custo_id,))
        custo = dict(cursor.fetchone())
    return jsonify(custo), 201

@app.route('/api/custos-operacionais/<int:custo_id>', methods=['PUT'])
def update_custo_operacional(custo_id):
    data = request.json
    dia = int(data['data'])
    semana = get_semana_from_dia(dia)
    
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute('''
            UPDATE custos_operacionais 
            SET data = ?, semana = ?, origem = ?, valor = ?
            WHERE id = ?
        ''', (dia, semana, data['origem'], float(data['valor']), custo_id))
        conn.commit()
        
        cursor.execute('SELECT * FROM custos_operacionais WHERE id = ?', (custo_id,))
        custo = dict(cursor.fetchone())
    return jsonify(custo)

@app.route('/api/custos-operacionais/<int:custo_id>', methods=['DELETE'])
def delete_custo_operacional(custo_id):
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute('DELETE FROM custos_operacionais WHERE id = ?', (custo_id,))
        conn.commit()
    return jsonify({'success': True})

@app.route('/api/custos-operacionais/total', methods=['GET'])
def get_total_custos_operacionais():
    semana = request.args.get('semana')
    origem = request.args.get('origem')
    
    with get_db() as conn:
        cursor = conn.cursor()
        query = 'SELECT SUM(valor) as total FROM custos_operacionais WHERE 1=1'
        params = []
        
        if semana:
            query += ' AND semana = ?'
            params.append(semana)
        if origem:
            query += ' AND origem = ?'
            params.append(origem)
        
        cursor.execute(query, params)
        result = cursor.fetchone()
        total = result['total'] if result['total'] else 0
    return jsonify({'total': total})

# VENDAS SEMANAIS
@app.route('/api/vendas', methods=['GET'])
def get_vendas():
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute('SELECT * FROM vendas_semanais ORDER BY semana')
        rows = cursor.fetchall()
        vendas = [dict(row) for row in rows]
    return jsonify(vendas)

@app.route('/api/vendas', methods=['POST'])
def add_venda():
    data = request.json
    valor_bruto = float(data['valor_bruto'])
    custo = float(data['custo'])
    lucro = valor_bruto - custo
    
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute('''
            INSERT INTO vendas_semanais (semana, quantidade, valor_bruto, custo, lucro)
            VALUES (?, ?, ?, ?, ?)
        ''', (data['semana'], int(data['quantidade']), valor_bruto, custo, lucro))
        conn.commit()
        venda_id = cursor.lastrowid
        
        cursor.execute('SELECT * FROM vendas_semanais WHERE id = ?', (venda_id,))
        venda = dict(cursor.fetchone())
    return jsonify(venda), 201

@app.route('/api/vendas/<int:venda_id>', methods=['PUT'])
def update_venda(venda_id):
    data = request.json
    valor_bruto = float(data['valor_bruto'])
    custo = float(data['custo'])
    lucro = valor_bruto - custo
    
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute('''
            UPDATE vendas_semanais 
            SET semana = ?, quantidade = ?, valor_bruto = ?, custo = ?, lucro = ?
            WHERE id = ?
        ''', (data['semana'], int(data['quantidade']), valor_bruto, custo, lucro, venda_id))
        conn.commit()
        
        cursor.execute('SELECT * FROM vendas_semanais WHERE id = ?', (venda_id,))
        venda = dict(cursor.fetchone())
    return jsonify(venda)

@app.route('/api/vendas/<int:venda_id>', methods=['DELETE'])
def delete_venda(venda_id):
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute('DELETE FROM vendas_semanais WHERE id = ?', (venda_id,))
        conn.commit()
    return jsonify({'success': True})

@app.route('/api/vendas/total', methods=['GET'])
def get_total_vendas():
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute('SELECT SUM(valor_bruto) as total_bruto, SUM(lucro) as total_lucro FROM vendas_semanais')
        result = cursor.fetchone()
        total_bruto = result['total_bruto'] if result['total_bruto'] else 0
        total_lucro = result['total_lucro'] if result['total_lucro'] else 0
    return jsonify({'total_bruto': total_bruto, 'total_lucro': total_lucro})

# VENDAS DIÁRIAS
@app.route('/api/vendas-diarias', methods=['GET'])
def get_vendas_diarias():
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute('SELECT * FROM vendas_diarias ORDER BY dia')
        rows = cursor.fetchall()
        vendas = [dict(row) for row in rows]
    return jsonify(vendas)

@app.route('/api/vendas-diarias', methods=['POST'])
def add_venda_diaria():
    data = request.json
    valor_bruto = float(data['valor_bruto'])
    custo = float(data['custo'])
    lucro = valor_bruto - custo
    
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute('''
            INSERT INTO vendas_diarias (dia, quantidade, valor_bruto, custo, lucro)
            VALUES (?, ?, ?, ?, ?)
        ''', (int(data['dia']), int(data['quantidade']), valor_bruto, custo, lucro))
        conn.commit()
        venda_id = cursor.lastrowid
        
        cursor.execute('SELECT * FROM vendas_diarias WHERE id = ?', (venda_id,))
        venda = dict(cursor.fetchone())
    return jsonify(venda), 201

@app.route('/api/vendas-diarias/<int:venda_id>', methods=['PUT'])
def update_venda_diaria(venda_id):
    data = request.json
    valor_bruto = float(data['valor_bruto'])
    custo = float(data['custo'])
    lucro = valor_bruto - custo
    
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute('''
            UPDATE vendas_diarias 
            SET dia = ?, quantidade = ?, valor_bruto = ?, custo = ?, lucro = ?
            WHERE id = ?
        ''', (int(data['dia']), int(data['quantidade']), valor_bruto, custo, lucro, venda_id))
        conn.commit()
        
        cursor.execute('SELECT * FROM vendas_diarias WHERE id = ?', (venda_id,))
        venda = dict(cursor.fetchone())
    return jsonify(venda)

@app.route('/api/vendas-diarias/<int:venda_id>', methods=['DELETE'])
def delete_venda_diaria(venda_id):
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute('DELETE FROM vendas_diarias WHERE id = ?', (venda_id,))
        conn.commit()
    return jsonify({'success': True})

@app.route('/api/vendas-diarias/total', methods=['GET'])
def get_total_vendas_diarias():
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute('SELECT SUM(valor_bruto) as total_bruto, SUM(lucro) as total_lucro FROM vendas_diarias')
        result = cursor.fetchone()
        total_bruto = result['total_bruto'] if result['total_bruto'] else 0
        total_lucro = result['total_lucro'] if result['total_lucro'] else 0
    return jsonify({'total_bruto': total_bruto, 'total_lucro': total_lucro})

# PROLABORE
@app.route('/api/prolabore', methods=['GET'])
def get_prolabores():
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute('SELECT * FROM prolabores ORDER BY semana')
        rows = cursor.fetchall()
        prolabores = [dict(row) for row in rows]
    return jsonify(prolabores)

@app.route('/api/prolabore', methods=['POST'])
def add_prolabore():
    data = request.json
    valor_bruto = float(data['valor_bruto'])
    percentual_10 = valor_bruto * 0.10
    valor_investimento = float(data['valor_investimento'])
    valor_caixa = valor_bruto - percentual_10 - valor_investimento
    
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute('''
            INSERT INTO prolabores (semana, valor_bruto, percentual_10, valor_investimento, valor_caixa)
            VALUES (?, ?, ?, ?, ?)
        ''', (data['semana'], valor_bruto, percentual_10, valor_investimento, valor_caixa))
        conn.commit()
        prolabore_id = cursor.lastrowid
        
        cursor.execute('SELECT * FROM prolabores WHERE id = ?', (prolabore_id,))
        prolabore = dict(cursor.fetchone())
    return jsonify(prolabore), 201

@app.route('/api/prolabore/<int:prolabore_id>', methods=['PUT'])
def update_prolabore(prolabore_id):
    data = request.json
    valor_bruto = float(data['valor_bruto'])
    percentual_10 = valor_bruto * 0.10
    valor_investimento = float(data['valor_investimento'])
    valor_caixa = valor_bruto - percentual_10 - valor_investimento
    
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute('''
            UPDATE prolabores 
            SET semana = ?, valor_bruto = ?, percentual_10 = ?, valor_investimento = ?, valor_caixa = ?
            WHERE id = ?
        ''', (data['semana'], valor_bruto, percentual_10, valor_investimento, valor_caixa, prolabore_id))
        conn.commit()
        
        cursor.execute('SELECT * FROM prolabores WHERE id = ?', (prolabore_id,))
        prolabore = dict(cursor.fetchone())
    return jsonify(prolabore)

@app.route('/api/prolabore/<int:prolabore_id>', methods=['DELETE'])
def delete_prolabore(prolabore_id):
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute('DELETE FROM prolabores WHERE id = ?', (prolabore_id,))
        conn.commit()
    return jsonify({'success': True})

# FECHAMENTO DIÁRIO
@app.route('/api/fechamento-diario/<int:dia>', methods=['GET'])
def get_fechamento_diario(dia):
    with get_db() as conn:
        cursor = conn.cursor()
        
        # Calcular vendas do dia
        cursor.execute('SELECT SUM(valor_bruto) as total FROM vendas_diarias WHERE dia = ?', (dia,))
        result = cursor.fetchone()
        total_vendas = result['total'] if result['total'] else 0
        
        # Calcular custos operacionais do dia
        cursor.execute('SELECT SUM(valor) as total FROM custos_operacionais WHERE data = ?', (dia,))
        result = cursor.fetchone()
        total_custos = result['total'] if result['total'] else 0
        
        fechamento = {
            'dia': dia,
            'total_vendido': total_vendas,
            'total_custos': total_custos,
            'lucro_liquido': total_vendas - total_custos
        }
    
    return jsonify(fechamento)

@app.route('/api/fechamento-diario/<int:dia>', methods=['POST'])
def salvar_fechamento_diario(dia):
    with get_db() as conn:
        cursor = conn.cursor()
        
        # Calcular vendas do dia
        cursor.execute('SELECT SUM(valor_bruto) as total FROM vendas_diarias WHERE dia = ?', (dia,))
        result = cursor.fetchone()
        total_vendas = result['total'] if result['total'] else 0
        
        # Calcular custos operacionais do dia
        cursor.execute('SELECT SUM(valor) as total FROM custos_operacionais WHERE data = ?', (dia,))
        result = cursor.fetchone()
        total_custos = result['total'] if result['total'] else 0
        
        lucro_liquido = total_vendas - total_custos
        
        # Inserir ou atualizar fechamento
        cursor.execute('''
            INSERT INTO fechamentos_diarios (dia, total_vendido, total_custos, lucro_liquido)
            VALUES (?, ?, ?, ?)
            ON CONFLICT(dia) DO UPDATE SET
                total_vendido = excluded.total_vendido,
                total_custos = excluded.total_custos,
                lucro_liquido = excluded.lucro_liquido,
                created_at = CURRENT_TIMESTAMP
        ''', (dia, total_vendas, total_custos, lucro_liquido))
        conn.commit()
        
        fechamento = {
            'dia': dia,
            'total_vendido': total_vendas,
            'total_custos': total_custos,
            'lucro_liquido': lucro_liquido
        }
    
    return jsonify(fechamento), 201

@app.route('/api/fechamentos-diarios', methods=['GET'])
def get_todos_fechamentos_diarios():
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute('SELECT * FROM fechamentos_diarios ORDER BY dia')
        rows = cursor.fetchall()
        fechamentos = [dict(row) for row in rows]
    return jsonify(fechamentos)

# FECHAMENTO SEMANAL
@app.route('/api/fechamento/<semana>', methods=['GET'])
def get_fechamento_semanal(semana):
    with get_db() as conn:
        cursor = conn.cursor()
        
        # Calcular vendas da semana
        cursor.execute('SELECT SUM(valor_bruto) as total FROM vendas_semanais WHERE semana = ?', (semana,))
        result = cursor.fetchone()
        total_vendas = result['total'] if result['total'] else 0
        
        # Calcular custos operacionais da semana
        cursor.execute('SELECT SUM(valor) as total FROM custos_operacionais WHERE semana = ?', (semana,))
        result = cursor.fetchone()
        total_custos_operacionais = result['total'] if result['total'] else 0
        
        # Calcular custos fixos da semana
        if semana == '1-6':
            dias = (1, 6)
        elif semana == '7-13':
            dias = (7, 13)
        elif semana == '14-20':
            dias = (14, 20)
        elif semana == '21-27':
            dias = (21, 27)
        else:  # 28-31
            dias = (28, 31)
        
        cursor.execute('SELECT SUM(valor) as total FROM custos_fixos WHERE vencimento BETWEEN ? AND ?', dias)
        result = cursor.fetchone()
        total_custos_fixos = result['total'] if result['total'] else 0
        
        # Pegar pró-labore da semana
        cursor.execute('SELECT * FROM prolabores WHERE semana = ?', (semana,))
        prolabore = cursor.fetchone()
        
        prolabore_10 = prolabore['percentual_10'] if prolabore else 0
        valor_investimento = prolabore['valor_investimento'] if prolabore else 0
        valor_caixa = prolabore['valor_caixa'] if prolabore else 0
        
        fechamento = {
            'semana': semana,
            'total_vendido': total_vendas,
            'total_custos_operacionais': total_custos_operacionais,
            'total_custos_fixos': total_custos_fixos,
            'total_custos': total_custos_operacionais + total_custos_fixos,
            'lucro_liquido': total_vendas - (total_custos_operacionais + total_custos_fixos),
            'prolabore_10': prolabore_10,
            'valor_investimento': valor_investimento,
            'valor_caixa': valor_caixa
        }
    
    return jsonify(fechamento)

@app.route('/api/fechamento/<semana>', methods=['POST'])
def salvar_fechamento_semanal(semana):
    with get_db() as conn:
        cursor = conn.cursor()
        
        # Calcular vendas da semana
        cursor.execute('SELECT SUM(valor_bruto) as total FROM vendas_semanais WHERE semana = ?', (semana,))
        result = cursor.fetchone()
        total_vendas = result['total'] if result['total'] else 0
        
        # Calcular custos operacionais da semana
        cursor.execute('SELECT SUM(valor) as total FROM custos_operacionais WHERE semana = ?', (semana,))
        result = cursor.fetchone()
        total_custos_operacionais = result['total'] if result['total'] else 0
        
        # Calcular custos fixos da semana
        if semana == '1-6':
            dias = (1, 6)
        elif semana == '7-13':
            dias = (7, 13)
        elif semana == '14-20':
            dias = (14, 20)
        elif semana == '21-27':
            dias = (21, 27)
        else:  # 28-31
            dias = (28, 31)
        
        cursor.execute('SELECT SUM(valor) as total FROM custos_fixos WHERE vencimento BETWEEN ? AND ?', dias)
        result = cursor.fetchone()
        total_custos_fixos = result['total'] if result['total'] else 0
        
        # Pegar pró-labore da semana
        cursor.execute('SELECT * FROM prolabores WHERE semana = ?', (semana,))
        prolabore = cursor.fetchone()
        
        prolabore_10 = prolabore['percentual_10'] if prolabore else 0
        valor_investimento = prolabore['valor_investimento'] if prolabore else 0
        valor_caixa = prolabore['valor_caixa'] if prolabore else 0
        
        total_custos = total_custos_operacionais + total_custos_fixos
        lucro_liquido = total_vendas - total_custos
        
        # Inserir ou atualizar fechamento
        cursor.execute('''
            INSERT INTO fechamentos_semanais (
                semana, total_vendido, total_custos_operacionais, total_custos_fixos,
                total_custos, lucro_liquido, prolabore_10, valor_investimento, valor_caixa
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
            ON CONFLICT(semana) DO UPDATE SET
                total_vendido = excluded.total_vendido,
                total_custos_operacionais = excluded.total_custos_operacionais,
                total_custos_fixos = excluded.total_custos_fixos,
                total_custos = excluded.total_custos,
                lucro_liquido = excluded.lucro_liquido,
                prolabore_10 = excluded.prolabore_10,
                valor_investimento = excluded.valor_investimento,
                valor_caixa = excluded.valor_caixa,
                created_at = CURRENT_TIMESTAMP
        ''', (semana, total_vendas, total_custos_operacionais, total_custos_fixos,
              total_custos, lucro_liquido, prolabore_10, valor_investimento, valor_caixa))
        conn.commit()
        
        fechamento = {
            'semana': semana,
            'total_vendido': total_vendas,
            'total_custos_operacionais': total_custos_operacionais,
            'total_custos_fixos': total_custos_fixos,
            'total_custos': total_custos,
            'lucro_liquido': lucro_liquido,
            'prolabore_10': prolabore_10,
            'valor_investimento': valor_investimento,
            'valor_caixa': valor_caixa
        }
    
    return jsonify(fechamento), 201

@app.route('/api/fechamentos', methods=['GET'])
def get_todos_fechamentos():
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute('SELECT * FROM fechamentos_semanais ORDER BY semana')
        rows = cursor.fetchall()
        fechamentos = [dict(row) for row in rows]
    return jsonify(fechamentos)

@app.route('/api/fechamentos/<semana>', methods=['DELETE'])
def delete_fechamento_semanal(semana):
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute('DELETE FROM fechamentos_semanais WHERE semana = ?', (semana,))
        affected = cursor.rowcount
        conn.commit()
        
    if affected > 0:
        return jsonify({'success': True, 'message': 'Fechamento apagado com sucesso'})
    return jsonify({'error': 'Fechamento não encontrado'}), 404

# RESUMO MENSAL
@app.route('/api/resumo-mensal', methods=['GET'])
def get_resumo_mensal():
    with get_db() as conn:
        cursor = conn.cursor()
        
        # Totais de custos fixos
        cursor.execute('SELECT SUM(valor) as total FROM custos_fixos WHERE tipo = ?', ('casa',))
        total_custos_casa = cursor.fetchone()['total'] or 0
        
        cursor.execute('SELECT SUM(valor) as total FROM custos_fixos WHERE tipo = ?', ('loja',))
        total_custos_loja = cursor.fetchone()['total'] or 0
        
        # Total de custos operacionais
        cursor.execute('SELECT SUM(valor) as total FROM custos_operacionais')
        total_custos_operacionais = cursor.fetchone()['total'] or 0
        
        # Totais de vendas semanais
        cursor.execute('SELECT SUM(valor_bruto) as total_bruto, SUM(lucro) as total_lucro FROM vendas_semanais')
        result = cursor.fetchone()
        total_vendas = result['total_bruto'] or 0
        total_lucro_vendas = result['total_lucro'] or 0
        
        # Totais de vendas diárias
        cursor.execute('SELECT SUM(valor_bruto) as total_bruto, SUM(lucro) as total_lucro FROM vendas_diarias')
        result = cursor.fetchone()
        total_vendas_diarias = result['total_bruto'] or 0
        total_lucro_vendas_diarias = result['total_lucro'] or 0
        
        # Totais de pró-labore
        cursor.execute('SELECT SUM(valor_bruto) as total_bruto, SUM(valor_investimento) as total_inv, SUM(percentual_10) as total_10 FROM prolabores')
        result = cursor.fetchone()
        total_prolabore = result['total_bruto'] or 0
        total_investimento = result['total_inv'] or 0
        total_10_porcento = result['total_10'] or 0
        
        saldo_final = total_prolabore - total_10_porcento

        # total_vendas + total_vendas_diarias - total_custos_casa - total_custos_loja - total_custos_operacionais
        
    return jsonify({
        'custos_fixos_casa': total_custos_casa,
        'custos_fixos_loja': total_custos_loja,
        'custos_operacionais': total_custos_operacionais,
        'total_vendas': total_vendas,
        'total_vendas_diarias': total_vendas_diarias,
        'lucro_vendas': total_lucro_vendas,
        'lucro_vendas_diarias': total_lucro_vendas_diarias,
        'total_prolabore': total_prolabore,
        'total_investimento': total_investimento,
        'total_10_porcento': total_10_porcento,
        'saldo_final': saldo_final
    })

if __name__ == "__main__":
    app.run(debug=True)
