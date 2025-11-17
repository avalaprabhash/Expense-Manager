import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  FlatList,
  SafeAreaView,
  Keyboard,
  Alert,
  Platform, 
} from 'react-native';

import AsyncStorage from '@react-native-async-storage/async-storage';
import { Picker } from '@react-native-picker/picker'; 


const STORAGE_KEY = '@ExpenseManager:expenses';
const CATEGORIES = ['Food', 'Transport', 'Groceries', 'Bills', 'Entertainment', 'Other'];

const App = () => {

  const [expenses, setExpenses] = useState([]);
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState(CATEGORIES[0]); 
  const [sortOrder, setSortOrder] = useState('newest'); 
  const [filterMonth, setFilterMonth] = useState('All'); 


  useEffect(() => { loadExpenses(); }, []);
  useEffect(() => { saveExpenses(expenses); }, [expenses]);

  const loadExpenses = async () => {
    try {
      const storedExpenses = await AsyncStorage.getItem(STORAGE_KEY);
      if (storedExpenses !== null) {
        setExpenses(JSON.parse(storedExpenses));
      }
    } catch (e) { console.error('Failed to load expenses.', e); }
  };

  const saveExpenses = async (newExpenses) => {
    try {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(newExpenses));
    } catch (e) { console.error('Failed to save expenses.', e); }
  };

  const handleAddExpense = () => {
    if (!description.trim() || !amount.trim() || isNaN(parseFloat(amount)) || parseFloat(amount) <= 0) {
      Alert.alert('Error', 'Please enter a valid description and amount (> 0).');
      return;
    }
    const newExpense = {
      id: Date.now().toString(),
      description: description.trim(),
      amount: parseFloat(amount),
      category: category,
      timestamp: Date.now(),
      date: new Date().toLocaleDateString('en-IN'),
    };
    setExpenses(prevExpenses => [newExpense, ...prevExpenses]);
    setDescription('');
    setAmount('');
    setCategory(CATEGORIES[0]);
    Keyboard.dismiss();
  };

  const handleDeleteExpense = useCallback((id) => {
    Alert.alert(
      "Delete Expense",
      "Are you sure you want to delete this item?",
      [
        { text: "Cancel", style: "cancel" },
        { 
          text: "Delete", 
          onPress: () => setExpenses(prevExpenses => prevExpenses.filter(expense => expense.id !== id)),
          style: "destructive"
        }
      ]
    );
  }, []);


  const monthYearOptions = useMemo(() => {
    const dates = expenses.map(e => new Date(e.timestamp).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' }));
    const uniqueDates = ['All', ...new Set(dates)];
    return uniqueDates;
  }, [expenses]);

  const processedExpenses = useMemo(() => {
    let result = expenses;


    if (filterMonth !== 'All') {
      result = result.filter(expense => 
        new Date(expense.timestamp).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' }) === filterMonth
      );
    }


    const sortable = [...result];
    if (sortOrder === 'oldest') {
      return sortable.sort((a, b) => a.timestamp - b.timestamp);
    } 
    return sortable.sort((a, b) => b.timestamp - a.timestamp);
  }, [expenses, sortOrder, filterMonth]); 


  const totalExpense = useMemo(() => {
    return processedExpenses.reduce((sum, expense) => sum + expense.amount, 0);
  }, [processedExpenses]);


  const formatCurrency = (value) => `₹${value.toFixed(2)}`;
  const getCategoryColor = (cat) => {
      switch(cat) {
          case 'Food': return '#ffc107'; 
          case 'Transport': return '#17a2b8'; 
          case 'Groceries': return '#28a745'; 
          case 'Bills': return '#dc3545'; 
          default: return '#6c757d'; 
      }
  };


  const renderItem = ({ item }) => (
    <View style={styles.expenseItem}>
      <View style={styles.detailsContainer}>
        <Text style={styles.expenseDescription} numberOfLines={1}>{item.description}</Text>
        <View style={styles.categoryBadgeContainer}>
            <Text style={[styles.categoryBadge, { backgroundColor: getCategoryColor(item.category) }]}>{item.category}</Text>
            <Text style={styles.expenseDate}>{item.date}</Text>
        </View>
      </View>
      <View style={styles.amountContainer}>
        <Text style={styles.expenseAmount}>{formatCurrency(item.amount)}</Text>
        <TouchableOpacity 
          style={styles.deleteButton} 
          onPress={() => handleDeleteExpense(item.id)}
        >
          <Text style={styles.deleteButtonText}>🗑️</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <Text style={styles.header}>Expense Manager Pro</Text>


      <View style={styles.inputFormArea}>
        <View style={styles.rowInputs}>
            <TextInput
            style={[styles.input, { flex: 2 }]}
            placeholder="Description"
            value={description}
            onChangeText={setDescription}
            />
            <TextInput
            style={[styles.input, { flex: 1, marginLeft: 10 }]}
            placeholder="Amount"
            value={amount}
            onChangeText={setAmount}
            keyboardType="numeric"
            />
        </View>
    
        <View style={styles.pickerWrapper}>
            <Picker
                selectedValue={category}
                onValueChange={(itemValue) => setCategory(itemValue)}
                style={[styles.picker, Platform.OS === 'ios' && { height: 45 }]} // Fix iOS height
                itemStyle={Platform.OS === 'web' ? { height: 45, fontSize: 16 } : {}} // Fix Web/Android text size
            >
                {CATEGORIES.map(cat => (
                    <Picker.Item key={cat} label={cat} value={cat} />
                ))}
            </Picker>
        </View>

        <TouchableOpacity style={styles.addButton} onPress={handleAddExpense}>
          <Text style={styles.addButtonText}>Add Expense</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.summarySection}>

        <View style={styles.totalContainer}>
          <Text style={styles.totalText}>Total {filterMonth !== 'All' ? `(${filterMonth})` : ''} Spent:</Text>
          <Text style={styles.totalAmount}>{formatCurrency(totalExpense)}</Text>
        </View>

        
        <View style={styles.controlRow}>
          
            <View style={styles.filterWrapper}>
                <Text style={styles.sortLabel}>Filter:</Text>
            
                <View style={[styles.pickerWrapper, { height: 35, width: 120, marginBottom: 0, borderWidth: 0, backgroundColor: '#f8f9fa' }]}>
                    <Picker
                        selectedValue={filterMonth}
                        onValueChange={(itemValue) => setFilterMonth(itemValue)}
                        style={styles.filterPicker}
                        itemStyle={Platform.OS === 'web' ? { height: 35, fontSize: 14 } : {}}
                    >
                        {monthYearOptions.map(m => (
                            <Picker.Item key={m} label={m} value={m} />
                        ))}
                    </Picker>
                </View>
            </View>

     
            <View style={styles.sortContainer}>
                <Text style={styles.sortLabel}>Sort:</Text>
                <TouchableOpacity 
                    style={[styles.sortButton, sortOrder === 'newest' && styles.activeSort]}
                    onPress={() => setSortOrder('newest')}
                >
                    <Text style={[styles.sortButtonText, sortOrder === 'newest' && { color: '#fff' }]}>Newest</Text>
                </TouchableOpacity>
                <TouchableOpacity 
                    style={[styles.sortButton, sortOrder === 'oldest' && styles.activeSort]}
                    onPress={() => setSortOrder('oldest')}
                >
                    <Text style={[styles.sortButtonText, sortOrder === 'oldest' && { color: '#fff' }]}>Oldest</Text>
                </TouchableOpacity>
            </View>
        </View>
      </View>

 
      <FlatList
        data={processedExpenses}
        renderItem={renderItem}
        keyExtractor={item => item.id}
        ListEmptyComponent={() => (
          <Text style={styles.emptyText}>No expenses to display.</Text>
        )}
        style={styles.list}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8f9fa', paddingTop: Platform.OS === 'android' ? 30 : 0, },
  header: { fontSize: 26, fontWeight: 'bold', textAlign: 'center', marginBottom: 15, color: '#343a40', },
  inputFormArea: { padding: 15, backgroundColor: '#e9ecef', borderBottomWidth: 1, borderBottomColor: '#dee2e6', },
  rowInputs: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10, },
  input: { height: 45, backgroundColor: '#fff', borderColor: '#ced4da', borderWidth: 1, borderRadius: 6, paddingHorizontal: 12, fontSize: 16, },
  addButton: { backgroundColor: '#28a745', padding: 12, borderRadius: 6, alignItems: 'center', },
  addButtonText: { color: '#fff', fontSize: 18, fontWeight: 'bold', },
  

  pickerWrapper: { 
    height: 45, 
    borderColor: '#ced4da', 
    borderWidth: 1, 
    borderRadius: 6, 
    marginBottom: 10, 
    backgroundColor: '#fff', 
    overflow: 'hidden',
    justifyContent: 'center', 
  },
  picker: { 
    height: '100%', 
    width: '100%', 
    color: '#343a40',
  
    ...Platform.select({
      web: { 
        height: 45, 
        padding: 0, 
        margin: 0,
        backgroundColor: '#fff',
        border: 'none',
      },
    }),
  },
  
  
  summarySection: { padding: 15, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#dee2e6', },
  totalContainer: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10, },
  totalText: { fontSize: 16, fontWeight: '600', color: '#495057', },
  totalAmount: { fontSize: 22, fontWeight: 'bold', color: '#007bff', },
  controlRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingTop: 10, borderTopWidth: 1, borderTopColor: '#dee2e6', },

  
  filterWrapper: { flexDirection: 'row', alignItems: 'center', },
  filterPicker: { 
    width: 120, 
    height: '100%',
    
    ...Platform.select({
      web: { height: 35, padding: 0, margin: 0, border: 'none' },
    }),
  },
  
  sortContainer: { flexDirection: 'row', alignItems: 'center', },
  sortLabel: { fontSize: 14, marginRight: 8, color: '#495057', },
  sortButton: { paddingVertical: 5, paddingHorizontal: 10, borderRadius: 20, borderWidth: 1, borderColor: '#adb5bd', marginRight: 4, },
  activeSort: { backgroundColor: '#007bff', borderColor: '#007bff', },
  sortButtonText: { fontSize: 13, color: '#495057', },
  
  list: { flex: 1, },
  expenseItem: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 12, paddingHorizontal: 15, borderBottomWidth: 1, borderBottomColor: '#f8f9fa', backgroundColor: '#fff', },
  detailsContainer: { flex: 2, marginRight: 10, },
  expenseDescription: { fontSize: 16, fontWeight: '500', color: '#343a40', },
  categoryBadgeContainer: { flexDirection: 'row', alignItems: 'center', marginTop: 4, },
  categoryBadge: { fontSize: 10, color: '#fff', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4, overflow: 'hidden', fontWeight: 'bold', marginRight: 8, },
  expenseDate: { fontSize: 12, color: '#6c757d', },
  amountContainer: { flexDirection: 'row', alignItems: 'center', },
  expenseAmount: { fontSize: 16, fontWeight: 'bold', color: '#dc3545', marginRight: 10, },
  deleteButton: { padding: 5, },
  deleteButtonText: { fontSize: 20, color: '#dc3545', },
  emptyText: { textAlign: 'center', marginTop: 50, fontSize: 16, color: '#6c757d', },
});

export default App;
