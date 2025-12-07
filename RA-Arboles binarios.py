class nodo:
    def __init__(self,valor):
        self.valor = valor
        self.izquierda = None
        self.derecha = None

class arbolbinario:
    def __init__(self):
        self.raiz = None
        self.listaHex = [50,20,70,10,30,60,80]

    def insertar(self, valor):
        if self.raiz is None:
            self.raiz = nodo(valor)
        else:
            self._insertar(self.raiz, valor)
    def _insertar(self, nodo_actual, valor):
        if valor < nodo_actual.valor:
            if nodo_actual.izquierda is None:
                nodo_actual.izquierda = nodo(valor)
            else:
                self._insertar(nodo_actual.izquierda, valor)
        else:
            if nodo_actual.derecha is None:
                nodo_actual.derecha = nodo(valor)
            else:
                self._insertar(nodo_actual.derecha, valor)

    def inorden(self, nodo_actual=None):
        if nodo_actual is None:
            nodo_actual = self.raiz
        if nodo_actual:
            self.inorden(nodo_actual.izquierda)
            print(nodo_actual.valor, end=' ')
            self.inorden(nodo_actual.derecha)
        
    def _preorden(self, nodo):
        if nodo:
            print(nodo.valor, end=' ')
            self._preorden(nodo.izquierda)
            self._preorden(nodo.derecha)
    
    def preorden(self):
        self._preorden(self.raiz)

    def _postorden(self, nodo):
        if nodo:
            self._postorden(nodo.izquierda)
            self._postorden(nodo.derecha)
            print(nodo.valor, end=' ')
    
    def postorden(self):
        self._postorden(self.raiz)

    listaHex=[50,20,70,10,30,60,80]

arbol = arbolbinario()
for n in arbol.listaHex:
    arbol.insertar(n)

print("Recorrido inorden del árbol:")
arbol.inorden()
print()

print("Recorrido preorden del árbol:")
arbol.preorden()
print()

print("Recorrido postorden del árbol:")
arbol.postorden()
print("\n")

lista_blanceada = [40,20,60,10,30,50,70]

arbol_balanceado = arbolbinario()
for n in lista_blanceada:
    arbol_balanceado.insertar(n)

print("Recorrido inorden del árbol balanceado:")
arbol_balanceado.inorden()
print()

print("Recorrido preorden del árbol balanceado:")
arbol_balanceado.preorden()
print()

print("Recorrido postorden del árbol balanceado:")
arbol_balanceado.postorden()
print()