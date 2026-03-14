from odoo import models, fields

class ResCompany(models.Model):
    _inherit = "res.company"

    api_mode = fields.Selection(
        selection=[
            ("api_net", "API NET")
        ],
        string="API E-commerce"
    )
    token_api = fields.Char(string="Token")
    busqueda_ruc_dni = fields.Selection([('apiperu', 'APIPERU'), ('apimigo', 'Migo.pe'), ('apinet', 'API NET')], default="apiperu", string="API interna", required=True)