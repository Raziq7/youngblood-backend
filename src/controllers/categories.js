import Category from '../models/Category.js';import Product from '../models/Product.js';import {categorySchema,parse} from '../services/validate.js';
export async function listCategories(req,res){res.json(await Category.find().sort({name:1}).lean());}
export async function addCategory(req,res){res.status(201).json(await Category.create(parse(categorySchema,req.body)));}
export async function editCategory(req,res){const item=await Category.findByIdAndUpdate(req.params.id,parse(categorySchema,req.body),{new:true,runValidators:true});if(!item)return res.status(404).json({error:'Category not found'});res.json(item);}
export async function removeCategory(req,res){if(await Product.exists({category:req.params.id}))return res.status(409).json({error:'Move or delete products in this category first'});const item=await Category.findByIdAndDelete(req.params.id);if(!item)return res.status(404).json({error:'Category not found'});res.status(204).end();}
