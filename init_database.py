import sqlite3

def init_database():
    """Initialize the SQLite database with all required tables"""
    conn = sqlite3.connect('financeiro.db')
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
    conn.close()
    print("✅ Database initialized successfully!")

if __name__ == "__main__":
    init_database()
