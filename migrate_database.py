import sqlite3
from datetime import datetime

def migrate_database():
    """Adiciona colunas de mês e ano nas tabelas existentes"""
    conn = sqlite3.connect('financeiro.db')
    cursor = conn.cursor()
    
    # Mês e ano padrão (mês atual)
    mes_atual = datetime.now().strftime('%m')
    ano_atual = datetime.now().year
    
    try:
        # Migrar custos_fixos
        cursor.execute("ALTER TABLE custos_fixos ADD COLUMN mes TEXT DEFAULT '{}'".format(mes_atual))
        cursor.execute("ALTER TABLE custos_fixos ADD COLUMN ano INTEGER DEFAULT {}".format(ano_atual))
        print("✅ Tabela custos_fixos migrada")
    except sqlite3.OperationalError:
        print("⚠️ Colunas já existem em custos_fixos")
    
    try:
        # Migrar custos_operacionais
        cursor.execute("ALTER TABLE custos_operacionais ADD COLUMN mes TEXT DEFAULT '{}'".format(mes_atual))
        cursor.execute("ALTER TABLE custos_operacionais ADD COLUMN ano INTEGER DEFAULT {}".format(ano_atual))
        print("✅ Tabela custos_operacionais migrada")
    except sqlite3.OperationalError:
        print("⚠️ Colunas já existem em custos_operacionais")
    
    try:
        # Migrar vendas_semanais
        cursor.execute("ALTER TABLE vendas_semanais ADD COLUMN mes TEXT DEFAULT '{}'".format(mes_atual))
        cursor.execute("ALTER TABLE vendas_semanais ADD COLUMN ano INTEGER DEFAULT {}".format(ano_atual))
        print("✅ Tabela vendas_semanais migrada")
    except sqlite3.OperationalError:
        print("⚠️ Colunas já existem em vendas_semanais")
    
    try:
        # Migrar vendas_diarias
        cursor.execute("ALTER TABLE vendas_diarias ADD COLUMN mes TEXT DEFAULT '{}'".format(mes_atual))
        cursor.execute("ALTER TABLE vendas_diarias ADD COLUMN ano INTEGER DEFAULT {}".format(ano_atual))
        print("✅ Tabela vendas_diarias migrada")
    except sqlite3.OperationalError:
        print("⚠️ Colunas já existem em vendas_diarias")
    
    try:
        # Migrar prolabores
        cursor.execute("ALTER TABLE prolabores ADD COLUMN mes TEXT DEFAULT '{}'".format(mes_atual))
        cursor.execute("ALTER TABLE prolabores ADD COLUMN ano INTEGER DEFAULT {}".format(ano_atual))
        print("✅ Tabela prolabores migrada")
    except sqlite3.OperationalError:
        print("⚠️ Colunas já existem em prolabores")
    
    try:
        # Migrar fechamentos_semanais
        cursor.execute("ALTER TABLE fechamentos_semanais ADD COLUMN mes TEXT DEFAULT '{}'".format(mes_atual))
        cursor.execute("ALTER TABLE fechamentos_semanais ADD COLUMN ano INTEGER DEFAULT {}".format(ano_atual))
        print("✅ Tabela fechamentos_semanais migrada")
    except sqlite3.OperationalError:
        print("⚠️ Colunas já existem em fechamentos_semanais")
    
    try:
        # Migrar fechamentos_diarios
        cursor.execute("ALTER TABLE fechamentos_diarios ADD COLUMN mes TEXT DEFAULT '{}'".format(mes_atual))
        cursor.execute("ALTER TABLE fechamentos_diarios ADD COLUMN ano INTEGER DEFAULT {}".format(ano_atual))
        print("✅ Tabela fechamentos_diarios migrada")
    except sqlite3.OperationalError:
        print("⚠️ Colunas já existem em fechamentos_diarios")
    
    conn.commit()
    conn.close()
    print("\n✅ Migração concluída com sucesso!")

if __name__ == "__main__":
    migrate_database()