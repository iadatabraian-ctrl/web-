import importlib.util
import pathlib
import unittest

ruta = pathlib.Path(__file__).parent.parent / "herramientas" / "buscar-locales.py"
spec = importlib.util.spec_from_file_location("buscar", ruta)
b = importlib.util.module_from_spec(spec)
spec.loader.exec_module(b)


def local(nombre, i=1, **k):
    return {"names": {"primary": nombre}, "confidence": 0.8, "phones": [f"+5989900000{i}"],
            "taxonomy": {"primary": "clothing_store"}, "addresses": [{"locality": "Rocha"}], **k}


class Filtro(unittest.TestCase):
    def pasan(self, locales, **k):
        return [x["nombre"] for x in b.filtrar(locales, **k)[0]]

    def test_descarta(self):
        for extra in ({"websites": ["https://tienda.com.uy"]}, {"emails": ["ventas@tienda.com.uy"]}, {"phones": ["+59822013115"]},
                      {"confidence": 0.2}, {"operating_status": "permanently_closed"}, {"taxonomy": {"primary": "gym"}}):
            self.assertEqual(self.pasan([local("Tienda", **extra)]), [], extra)

    def test_redes_no_son_web(self):
        r = b.filtrar([local("Tienda", websites=["https://www.instagram.com/tienda.uy/"], emails=["tienda@gmail.com"])])[0]
        self.assertEqual(r[0]["instagram"], "tienda.uy")

    def test_repetidos_y_conocidos(self):
        self.assertEqual(self.pasan([local("Ágata", 1), local("Agata", 2)]), ["Ágata"])
        self.assertEqual(self.pasan([local("La Tienda")], ya=["la_tienda"]), [])
        self.assertEqual(self.pasan([local("Boutique Luna")], ya=["boutique_luna_rocha"]), [])
        self.assertEqual(self.pasan([local("Una", 1), local("Una", 2, websites=["https://una.uy"])]), [])
        self.assertEqual(self.pasan([local("Cadena", i) for i in range(5)]), [])


if __name__ == "__main__":
    unittest.main()
